/* =====================================================================
   5. CONFIGURACIÓN / SESIÓN SUPABASE
   ------------------------------------------------------------------ */
function getCreds() {
  return {
    url: (localStorage.getItem(CFG.storeUrl) || DEFAULT_SUPABASE_URL || '').trim(),
    key: (localStorage.getItem(CFG.storeKey) || DEFAULT_SUPABASE_ANON_KEY || '').trim()
  };
}

function initSupabase() {
  if (!window.supabase) {
    /* sin CDN de supabase-js: modo local disponible, nube deshabilitada */
    const n = $('setupNotice');
    if (n) {
      n.classList.remove('hidden');
      n.innerHTML = '<div><b>Sin librería de Supabase (CDN bloqueado).</b> Puedes trabajar en modo local y sincronizar luego desde una conexión con internet.</div>';
    }
    const b = $('btnLogin'); if (b) { b.disabled = true; b.textContent = 'Nube no disponible sin CDN'; }
    return false;
  }
  const { url, key } = getCreds();
  if (!url || !key) { $('setupNotice')?.classList.remove('hidden'); return false; }
  $('setupNotice')?.classList.add('hidden');
  try {
    S.sb = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return true;
  } catch (e) {
    console.error(e);
    toast('URL/Key de Supabase inválidas', 'err');
    return false;
  }
}

function openConfigModal() {
  const { url, key } = getCreds();
  $('cfgUrl').value = url;
  $('cfgKey').value = key;
  openModal('configModal');
}
function closeConfigModal() { closeModal('configModal'); }

function saveSupabaseConfig() {
  const url = $('cfgUrl').value.trim().replace(/\/+$/, '');
  const key = $('cfgKey').value.trim();
  if (!url || !key) return toast('Completa la URL y la anon key', 'err');
  if (!/^https?:\/\/.+\.supabase\.co$/.test(url)) return toast('La URL debe ser https://xxxx.supabase.co', 'err');
  localStorage.setItem(CFG.storeUrl, url);
  localStorage.setItem(CFG.storeKey, key);
  closeConfigModal();
  if (initSupabase()) {
    toast('Credenciales guardadas · verificando sesión', 'info');
    checkSession();
  }
}

function clearSupabaseConfig() {
  localStorage.removeItem(CFG.storeUrl);
  localStorage.removeItem(CFG.storeKey);
  S.sb = null;
  $('cfgUrl').value = ''; $('cfgKey').value = '';
  $('setupNotice')?.classList.remove('hidden');
  toast('Credenciales borradas de este navegador', 'info');
}

async function checkSession() {
  if (!S.sb) return;
  try {
    const { data } = await S.sb.auth.getSession();
    if (data?.session) {
      S.user = data.session.user;
      S.mode = 'cloud';
      await showApp();
    }
  } catch (e) {
    console.warn('Sesión no disponible:', e?.message || e);
  }
}

/* ---------------------------------------------------------------------
   6. AUTENTICACIÓN
   ------------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', boot);

async function boot() {
  wireForm();
  renderAuthPreview();
  loadCalibration();
  fillSeriesSelectors();
  syncSeriesUI('metropolitan', 4, true);
  updatePreview();

  const ok = initSupabase();
  if (ok) {
    await checkSession();
    try {
      S.sb.auth.onAuthStateChange((evt) => {
        if (evt === 'SIGNED_OUT') { S.user = null; S.mode = null; location.reload(); }
      });
    } catch { /* noop */ }
  }
  if (!ok) $('setupNotice')?.classList.remove('hidden');
  S.ready = true;
}

function renderAuthPreview() {
  const host = $('authHwPreview');
  if (!host) return;
  host.innerHTML = [
    ['ascend', 'sv_ascend', 'Ascend', 'Minimalista al ras'],
    ['metropolitan', 'sv_metro', 'Metropolitan', 'Plano sin tornillos'],
    ['echo', 'sv_echo', 'Echo', 'Decora tradicional'],
  ].map(([k, img, n, s]) => `<figure class="aside-fig">
      <img src="${assetURL(img + '.webp')}" alt="Savant ${n}">
      <figcaption><b>${n}</b><span>${s}</span></figcaption>
    </figure>`).join('');
}

function wireForm() {
  const form = $('loginForm');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('loginEmail').value.trim();
    const password = $('loginPassword').value;
    const err = $('authError');
    err.classList.add('hidden');

    if (!S.sb && !initSupabase()) {
      err.textContent = 'Primero configura las credenciales de Supabase (abajo).';
      err.classList.remove('hidden');
      return;
    }
    const btn = $('btnLogin');
    btn.disabled = true; btn.textContent = 'Conectando…';
    try {
      const { data, error } = await S.sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      S.user = data.user;
      S.mode = 'cloud';
      await showApp();
    } catch (ex) {
      const map = {
        'Invalid login credentials': 'Correo o contraseña incorrectos.',
        'Email not confirmed': 'El correo aún no está confirmado en Supabase.',
        'Failed to fetch': 'No se pudo conectar. Revisa la URL del proyecto y tu internet.'
      };
      err.textContent = map[ex.message] || ('Error de acceso: ' + ex.message);
      err.classList.remove('hidden');
    } finally {
      btn.disabled = false; btn.textContent = 'Entrar al estudio';
    }
  });

  $('btnLocalMode').addEventListener('click', enterLocalMode);
}

function enterLocalMode() {
  S.mode = 'local';
  S.user = { id: 'local-user', email: 'taller-local' };
  showApp();
}

async function logout() {
  if (S.mode === 'cloud' && S.sb) await S.sb.auth.signOut();
  location.reload();
}

async function showApp() {
  $('authScreen').classList.add('hidden');
  $('appScreen').classList.remove('hidden');
  $('userEmail').textContent = S.user?.email || '—';
  $('modeBadge').innerHTML = S.mode === 'cloud'
    ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#0f9d6a" stroke-width="2.6"><path d="m20 6-11 11-5-5"/></svg> Nube · Supabase'
    : '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#b8730c" stroke-width="2.4"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg> Local · este equipo';
  await loadProjects();
  await ensureUsableProject();
  buildSwatches();
  renderSeriesCards();
  if (S.mode === 'cloud') { subscribeRealtime(); maybeOfferMigration(); }
}

function setSync(text, state = 'ok') {
  const badge = $('syncBadge');
  const dot = state === 'ok' ? '#0f9d6a' : state === 'err' ? '#c8382f' : '#b8730c';
  badge.innerHTML = `<span style="width:6px;height:6px;border-radius:50%;background:${dot};display:inline-block"></span><span id="syncText">${escapeHtml(text)}</span>`;
}

/* --- sincronización en tiempo real (Supabase Realtime) ---
   Requiere: alter publication supabase_realtime add table public.keypads, public.projects;
   Si no está habilitado, la app sigue funcionando con recarga manual. */
function subscribeRealtime() {
  if (S.mode !== 'cloud' || !S.sb || !S.user) return;
  try {
    if (S.channel) { S.sb.removeChannel(S.channel); S.channel = null; }
    S.channel = S.sb.channel('be-live-' + S.user.id)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'keypads', filter: `user_id=eq.${S.user.id}` },
        () => {
          clearTimeout(S.liveTimer);
          S.liveTimer = setTimeout(() => {
            if (!document.hidden && S.mode === 'cloud') loadKeypads();
          }, 800);
        })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') setSync('Tiempo real activo', 'ok');
      });
  } catch (e) { console.warn('Realtime no disponible', e); }
}

/* ---------------------------------------------------------------------
   7. CAPA DE DATOS (cloud ⇄ local)
   ------------------------------------------------------------------ */
const LS = {
  read() {
    try { return JSON.parse(localStorage.getItem(CFG.storeLocal) || '{"projects":[],"keypads":[]}'); }
    catch { return { projects: [], keypads: [] }; }
  },
  write(d) { localStorage.setItem(CFG.storeLocal, JSON.stringify(d)); }
};

const DB = {
  async listProjects() {
    if (S.mode === 'local') {
      return LS.read().projects.slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    }
    const { data, error } = await S.sb.from('projects').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },
  async createProject(name) {
    const row = { name, user_id: S.user.id, created_at: new Date().toISOString() };
    if (S.mode === 'local') {
      const d = LS.read();
      row.id = 'p-' + Date.now().toString(36);
      d.projects.push(row); LS.write(d);
      return row;
    }
    const { data, error } = await S.sb.from('projects').insert({ name, user_id: S.user.id }).select().single();
    if (error) throw error;
    return data;
  },
  async renameProject(id, name) {
    if (S.mode === 'local') {
      const d = LS.read();
      const p = d.projects.find(x => x.id === id); if (p) p.name = name;
      LS.write(d); return;
    }
    const { error } = await S.sb.from('projects').update({ name }).eq('id', id);
    if (error) throw error;
  },
  async deleteProject(id) {
    if (S.mode === 'local') {
      const d = LS.read();
      d.projects = d.projects.filter(p => p.id !== id);
      d.keypads = d.keypads.filter(k => k.project_id !== id);
      LS.write(d); return;
    }
    const { error } = await S.sb.from('projects').delete().eq('id', id);
    if (error) throw error;
  },
  async listKeypads(projectId) {
    if (S.mode === 'local') {
      return LS.read().keypads
        .filter(k => k.project_id === projectId)
        .sort((a, b) => (a.position_order - b.position_order) || (a.created_at < b.created_at ? -1 : 1));
    }
    const { data, error } = await S.sb.from('keypads').select('*')
      .eq('project_id', projectId)
      .order('position_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  },
  async createKeypads(rows) {
    if (!rows.length) return [];
    if (S.mode === 'local') {
      const d = LS.read();
      const made = rows.map((r, i) => ({
        id: 'k-' + Date.now().toString(36) + '-' + i,
        created_at: new Date().toISOString(),
        ...r
      }));
      d.keypads.push(...made); LS.write(d);
      return made;
    }
    const { data, error } = await S.sb.from('keypads').insert(rows).select();
    if (error) throw error;
    return data || [];
  },
  async updateKeypad(id, patch) {
    if (S.mode === 'local') {
      const d = LS.read();
      const k = d.keypads.find(x => x.id === id);
      if (k) Object.assign(k, patch);
      LS.write(d); return;
    }
    const { error } = await S.sb.from('keypads').update(patch).eq('id', id);
    if (error) throw error;
  },
  async deleteKeypad(id) {
    if (S.mode === 'local') {
      const d = LS.read();
      d.keypads = d.keypads.filter(k => k.id !== id);
      LS.write(d); return;
    }
    const { error } = await S.sb.from('keypads').delete().eq('id', id);
    if (error) throw error;
  }
};

function handleDbError(prefix, err) {
  console.error(err);
  const msg = err?.message || String(err);
  let hint = '';
  if (/relation .* does not exist/i.test(msg)) hint = ' · Ejecuta supabase_schema.sql en el SQL Editor.';
  if (/row-level security|policy/i.test(msg)) hint = ' · Revisa las políticas RLS (auth.uid() = user_id).';
  toast(prefix + ': ' + msg + hint, 'err', 7000);
}

/* ---------------------------------------------------------------------
   8. PROYECTOS
   ------------------------------------------------------------------ */
async function loadProjects() {
  setSync('Cargando…', 'load');
  try {
    S.projects = await DB.listProjects();
    S.projects = await purgeLegacyProjects(S.projects);
    if (!S.projects.length) {
      /* sin proyectos: no se inventa ninguno; se crea el primero cuando el usuario guarda */
      S.currentProjectId = null;
      renderProjectSelector();
      renderEmptyProjectState();
      return;
    }
    if (!S.currentProjectId || !S.projects.some(p => p.id === S.currentProjectId)) {
      S.currentProjectId = S.projects[0].id;
    }
    renderProjectSelector();
    await loadKeypads();
  } catch (e) {
    handleDbError('Error leyendo proyectos', e);
    setSync('Error de sincronización', 'err');
  }
}

function renderProjectSelector() {
  const sel = $('projectSelector');
  sel.innerHTML = S.projects.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
  sel.value = S.currentProjectId;
  const cur = S.projects.find(p => p.id === S.currentProjectId);
  $('projectTitle').textContent = cur?.name || '—';
}

async function switchProject(id) {
  if (!id || id === S.currentProjectId) return;
  S.currentProjectId = id;
  resetForm();
  renderProjectSelector();
  await loadKeypads();
}

let projectDialogMode = null; // 'create' | 'edit'
function openProjectDialog(edit = false) {
  projectDialogMode = edit ? 'edit' : 'create';
  const cur = S.projects.find(p => p.id === S.currentProjectId);
  $('projectModalTitle').textContent = edit ? 'Renombrar proyecto' : 'Nuevo proyecto';
  $('projectNameInput').value = edit ? (cur?.name || '') : '';
  $('projectDanger').classList.toggle('hidden', !edit);
  openModal('projectModal');
  setTimeout(() => $('projectNameInput').focus(), 60);
}

async function submitProjectDialog() {
  const name = $('projectNameInput').value.trim();
  if (!name) return toast('Escribe un nombre para el proyecto', 'err');
  try {
    if (projectDialogMode === 'edit') {
      await DB.renameProject(S.currentProjectId, name);
      toast('Proyecto actualizado');
    } else {
      const p = await DB.createProject(name);
      S.projects.unshift(p);
      S.currentProjectId = p.id;
      toast('Proyecto creado');
    }
    closeModal('projectModal');
    renderProjectSelector();
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo guardar el proyecto', e); }
}

async function deleteCurrentProject() {
  const cur = S.projects.find(p => p.id === S.currentProjectId);
  if (!cur) return;
  if ((S.projects || []).length <= 1) {
    toast('Necesitas al menos un proyecto: crea otro antes de borrar este', 'err');
    return;
  }
  const ok = await confirmDialog(
    `Se eliminará "${cur.name}" con sus ${S.keypads.length} keypads. Esta acción no se puede deshacer.`,
    { title: 'Eliminar proyecto', okText: 'Eliminar definitivamente' }
  );
  if (!ok) return;
  try {
    await DB.deleteProject(cur.id);
    S.currentProjectId = null;
    closeModal('projectModal');
    toast('Proyecto eliminado');
    await loadProjects();
  } catch (e) { handleDbError('No se pudo eliminar', e); }
}

/* ---------------------------------------------------------------------
   9. KEYPADS
   ------------------------------------------------------------------ */
async function loadKeypads() {
  if (!S.currentProjectId) return;
  setSync('Sincronizando…', 'load');
  try {
    S.keypads = await DB.listKeypads(S.currentProjectId);
    refreshProject();
    updateProductionSummary();
    setSync(S.mode === 'cloud' ? 'Sincronizado' : 'Guardado local', 'ok');
  } catch (e) {
    handleDbError('Error cargando keypads', e);
    setSync('Error', 'err');
  }
}

function formatLabel(val) {
  const mode = $('textCase').value;
  const v = sanitizeLabel(val);
  if (mode === 'uppercase') return v.toUpperCase();
  if (mode === 'title') return v.replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());
  return v;
}

/* normaliza los inputs al escribir: mayúsculas opcionales, sin acentos ni símbolos, 7 car. */
/* Mientras se escribe solo se limpian caracteres inválidos: los espacios y el
   largo se respetan. El recorte final ocurre en normalizeInputFinal (blur) y
   otra vez al guardar. */
function normalizeInput(el) {
  const clean = sanitizeLabel(el.value, el, true);
  if (clean !== el.value) el.value = $('textCase').value === 'uppercase' ? clean.toUpperCase() : clean;
  updateCounters();
  updatePreview();
}

function normalizeInputFinal(el) {
  const clean = sanitizeLabel(el.value, el, false);
  if (clean !== el.value) el.value = $('textCase').value === 'uppercase' ? clean.toUpperCase() : clean;
  updateCounters();
  updatePreview();
}


/* ---------------------------------------------------------------------
   Selector de serie/modelo: habilita configuraciones y etiquetas reales
   ------------------------------------------------------------------ */
function syncSeriesUI(seriesKey, cfg, withDial) {
  const SR = seriesOf(seriesKey);
  const sel = $('kpSeries'), cfgSel = $('kpCfg'), dial = $('kpDial');
  if (!sel || !cfgSel) return;
  sel.value = SR.key;

  const want = SR.configs.includes(Number(cfg)) ? Number(cfg) : SR.configs[0];
  cfgSel.innerHTML = SR.configs.map(n => `<option value="${n}">${n} botones</option>`).join('');
  cfgSel.value = String(want);

  const canDial = !!SR.dial && dialAllowed(SR.key, want);
  if (dial) {
    dial.checked = canDial && withDial !== false;
    dial.disabled = !canDial;
    const f = dial.closest('.field');
    if (f) {
      /* ocultar de verdad: un control atenuado invita a pulsarlo y confunde */
      f.style.display = canDial ? '' : 'none';
      f.style.opacity = '1';
      f.title = '';
    }
  }

  for (let i = 1; i <= 6; i++) {
    const f = $('btn' + i) && $('btn' + i).closest('.field');
    if (f) f.style.display = i <= want ? '' : 'none';
  }
  const title = $('labelsTitle');
  if (title) title.textContent = `Etiquetas de las ${want} teclas · ${SR.name}`;

  const sku = $('seriesSku');
  if (sku) sku.textContent = SR.sku(want, !!($('kpDial') || {}).checked);
  const note = $('seriesNote');
  if (note) note.textContent = `${SR.style} · ${SR.note} · kit de grabado ${SR.engraving}`;
  /* el ajuste fino y los límites de grabado siguen a este layout */
  if (typeof syncCalibracionAlLayout === 'function') syncCalibracionAlLayout();
  if (typeof syncLabelLimits === 'function') syncLabelLimits();
}

function onSeriesChange() {
  const SR = seriesOf($('kpSeries').value);
  syncSeriesUI(SR.key, Number($('kpCfg').value) || SR.configs[0], $('kpDial') ? $('kpDial').checked : true);
  updatePreview();
  syncKeyCards();
  renderSeriesCards();
}
function onCfgChange() {
  syncSeriesUI($('kpSeries').value, Number($('kpCfg').value), $('kpDial') ? $('kpDial').checked : true);
  updatePreview();
  syncKeyCards();
}
function onDialChange() {
  updatePreview(); syncKeyCards();
  /* el SKU y la regla de grabado dependen del dial */
  if (typeof syncSeriesUI === 'function' && typeof $ === 'function') {
    const SR = seriesOf($('kpSeries').value);
    syncSeriesUI(SR.key, Number($('kpCfg').value) || 4, !!($('kpDial') || {}).checked);
    if (typeof updateProductionSummary === 'function') updateProductionSummary();
  }
}

function fillSeriesSelectors() {
  const opts = SERIES_KEYS.map(k => `<option value="${k}">${SERIES[k].name}</option>`).join('');
  ['kpSeries', 'bulkSeries'].forEach(id => {
    const el = $(id);
    if (el && !el.dataset.filled) { el.innerHTML = opts; el.dataset.filled = '1'; }
  });
}

function currentFormData() {
  return {
    name: $('kpName').value.trim(),
    location: $('kpLocation').value.trim(),
    color: $('kpColor').value,
    series: ($('kpSeries') || {}).value || 'metropolitan',
    btn_config: Number(($('kpCfg') || {}).value) || 4,
    has_dial: ($('kpDial') ? $('kpDial').checked : true),
    labels: Array.from({ length: 6 }, (_, i) => formatLabel(($('btn' + (i + 1)) || {}).value || '')),
    led_color: ($('kpLed') || {}).value || 'warm',
    button_specs: readButtonSpecs()
  };
}

/* --- icono + alineación por tecla (se guardan en button_specs jsonb) --- */
function readButtonSpecs() {
  const out = {};
  for (let i = 1; i <= 6; i++) {
    const ic = $('ico' + i), al = $('aln' + i);
    const icon = ic ? ic.value : 'none';
    const align = al ? al.value : 'center';
    if (icon !== 'none' || align !== 'center') out[i - 1] = { icon, align };
  }
  return out;
}

function specOf(kp, i) {
  const sp = (kp && kp.button_specs) || {};
  return sp[i] || sp[String(i)] || null;
}

function setButtonSpec(i, field, value) {
  const sel = $('i' + (field === 'icon' ? 'co' : 'aln') + i);
  if (sel) sel.value = value;
  updatePreview();
}

function updatePreview() {
  const f = currentFormData();
  const stage = $('stage');
  stage.classList.toggle('is-night', S.night);
  document.querySelectorAll('.label-counter').forEach(el => el.textContent = '');

  $('prevTitle').textContent = f.name || 'KP sin nombre';
  $('prevLoc').textContent = f.location || 'Ubicación sin definir';
  $('prevHw').innerHTML = productRender(
    { color: f.color, series: f.series, btn_config: f.btn_config, has_dial: f.has_dial,
      labels: f.labels, led_color: f.led_color, button_specs: f.button_specs },
    { night: S.night, led: f.led_color }
  );
  wireKeyHits();

  $('prevChipFinish').textContent = FINISH_LABEL[f.color] || f.color;
  const spec = $('hwSpecs');
  if (spec) {
    const SRS = seriesOf(f.series);
    const G = faceGeom(f.series, f.btn_config, previewCalibration(), f.has_dial);
    spec.innerHTML = [
      ['Chasis completo (A × W × P)', `${SRS.H.toFixed(1)} × ${SRS.W.toFixed(1)} × ${SRS.D.toFixed(1)} mm`],
      ['Ventana de la cara', `${nf(G.winW)} × ${nf(G.winH)} mm`],
      ['Bisel / sensor de luz', `${nf(G.bezel)} mm`],
      ['Tecla', `${nf(G.w)} × ${nf(G.h)} mm`],
      ['Separación entre teclas', `${nf(G.gx)} mm horizontal · ${nf(G.gy)} mm vertical`],
      ['Dial giratorio', G.dial ? `Ø ${nf(G.dialD)} mm` : 'no incluye'],
      ['Arco de LED', G.dial ? `${nf(G.arcH)} mm · 6 puntos` : 'no incluye'],
      ['Botones grabables', `${G.n} · texto 2.0–2.4 mm`],
      ['SKU / kit de grabado', `${SRS.sku(G.n, G.dial)} · ${SRS.engraving}`]
    ].map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join('');
    const chip = $('hwSpecsChip');
    if (chip) chip.textContent = `${SRS.sku(G.n, G.dial)} · ${nf(SRS.plate ? SRS.plate.W : SRS.W)} × ${nf(SRS.plate ? SRS.plate.H : SRS.H)} mm`;
  }
  const lt = $('labelsTitle');
  if (lt) lt.textContent = `Grabado por tecla · ${seriesOf(f.series).name} ${f.btn_config}${f.has_dial ? ' + dial' : ''}`;
  const hwT = $('hwTitle');
  if (hwT) {
    const SRS = seriesOf(f.series);
    hwT.textContent = `Savant ${SRS.name} · ${f.btn_config} botones${f.has_dial ? ' + dial' : ''}`;
    const hn = $('hwSeriesName'); if (hn) hn.textContent = `Savant ${SRS.name}`;
  }
  const ledDef = (typeof LED_COLORS !== 'undefined' ? LED_COLORS : []).find(c => c.k === f.led_color);
  $('prevChipLed').textContent = (ledDef ? ledDef.n : f.led_color) + (S.night ? ' · encendido' : '');

  document.querySelectorAll('.swatch').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.finish === f.color)));
  const swn = $('swatchName');
  if (swn) swn.textContent = FINISH_LABEL[f.color] || f.color;
  $('kpColor').value = f.color;
  $('previewFinish').value = f.color;
  $('segDay').setAttribute('aria-pressed', String(!S.night));
  $('segNight').setAttribute('aria-pressed', String(S.night));

  updateCounters();
}

/* la vista previa respeta la calibración de la pestaña de producción */
function previewCalibration() {
  const w = parseFloat($('calW')?.value), h = parseFloat($('calH')?.value);
  const gx = parseFloat($('calGapX')?.value), gy = parseFloat($('calGapY')?.value);
  return {
    w: Number.isFinite(w) && w > 0 ? w : HW.BTN_W,
    h: Number.isFinite(h) && h > 0 ? h : HW.BTN_H,
    gapX: Number.isFinite(gx) ? gx : HW.GAPX,
    gapY: Number.isFinite(gy) ? gy : HW.GAPY
  };
}

/* muestra únicamente las tarjetas de tecla que existen en la configuración */
function syncKeyCards() {
  const cfg = Number(($('kpCfg') || {}).value) || 4;
  const seriesKey = ($('kpSeries') || {}).value || 'metropolitan';
  const dial = $('kpDial') ? $('kpDial').checked : true;
  const geo = (typeof GEO_OF === 'function') ? GEO_OF(seriesKey, cfg, dial) : 'metro6';
  /* si la configuración no tiene render oficial (geo === null) hay que derivar
     las filas de la geometría real de la serie, no de un default de 4 */
  const SRk = seriesOf(seriesKey);
  const rowsFallback = (SRk && typeof SRk.rows === 'function')
    ? SRk.rows(cfg, dial).map(r => r.length)
    : [1, 1, 1, 1];
  const ROWSdef = (typeof ROWS !== 'undefined' && geo && ROWS[geo])
    ? ROWS[geo].slice()
    : rowsFallback.slice();
  const real = Math.min(cfg, ROWSdef.reduce((x, y) => x + y, 0));
  for (let i = 1; i <= 6; i++) {
    const card = document.querySelector(`[data-kecard="${i}"]`);
    if (!card) continue;
    const row = ROWSdef.findIndex((n, r) => ROWSdef.slice(0, r).reduce((x, y) => x + y, 0) < i && ROWSdef.slice(0, r + 1).reduce((x, y) => x + y, 0) >= i);
    const visible = i <= real;
    card.classList.toggle('hidden', !visible);
    if (visible) {
      const enFila = ROWSdef[row] || 1;
      const pos = enFila === 2 ? (i % 2 ? 'Izquierda' : 'Derecha') : 'Ancho completo';
      const num = card.querySelector('.kc-num');
      if (num) num.textContent = `${i} · Fila ${row + 1} · ${pos}`;
    }
  }
  const lt = $('labelsTitle');
  if (lt) lt.textContent = `Grabado por tecla · ${seriesOf(seriesKey).name} ${cfg}${dial ? ' + dial' : ''} · ${real} teclas`;
  const chipP = $('prevChipPhoto');
  if (chipP) {
    const hasPhoto = !!(typeof GEO_OF === 'function' && GEO_OF(seriesKey, cfg, dial));
    chipP.textContent = hasPhoto ? 'Render oficial Savant · color de paleta' : 'Vista 1:1 a escala real · medidas Savant';
  }
}

function updateCounters() {
  /* Una sola fuente de verdad: el contador de app_4 (actualizarContadores)
     conoce el ancho REAL de cada tecla del layout activo. Esta versión solo
     existe como respaldo si ese módulo no está cargado. */
  if (typeof actualizarContadores === 'function') return actualizarContadores();
  ['btn1', 'btn2', 'btn3', 'btn4', 'btn5', 'btn6'].forEach(id => {
    const el = $(id), out = document.querySelector(`[data-counter="${id}"]`);
    if (!el || !out) return;
    const v = el.value.trim();
    const m = labelMetrics(v);
    const tope = Number(el.dataset.max) || LABEL_MAX;
    out.textContent = v
      ? `${v.length}/${tope} · ${m.lines} línea${m.lines > 1 ? 's' : ''} · ${nf(m.size, 1)} mm`
      : `Sin grabado · máx. ${tope} car.`;
  });
}

function setNightMode(v) {
  S.night = !!v;
  updatePreview();
}

function onFinishSelect(v) {
  $('kpColor').value = v;
  updatePreview();
}

async function saveKeypad() {
  await getOrCreateProjectId();
  if (!S.currentProjectId) return;
  const f = currentFormData();
  if (!f.name) { toast('Ponle un nombre al keypad (ej. KP 01 · Dormitorio)', 'err'); $('kpName').focus(); return; }
  /* el límite es el ANCHO REAL en milímetros de cada tecla, no un conteo.
     "SAMMY ON" mide ≈12 mm y cabe en una dividida de 15.4 mm: no se bloquea. */
  const tr = (typeof teclasReales === 'function')
    ? teclasReales({ series: f.series, btn_config: f.btn_config, has_dial: f.has_dial }).teclas
    : [];
  if (typeof validarEtiquetaEnTecla === 'function') {
    const malas = f.labels
      .map((v, i) => ({ i, v: String(v || ''), t: tr[i] }))
      .filter(x => x.t && x.v.trim() && !validarEtiquetaEnTecla(x.v, x.t).cabe);
    if (malas.length) {
      const m = malas[0];
      const plan = validarEtiquetaEnTecla(m.v, m.t);
      toast(`La tecla ${m.i + 1} se sale: "${m.v.split('\n')[0]}" ocupa ${nf(plan.ancho, 1)} mm y la tecla tiene ${nf(plan.anchoUtil, 1)} mm útiles. Acórtalo o usa 2 líneas.`, 'err');
      return;
    }
  }

  const payload = {
    project_id: S.currentProjectId,
    user_id: S.user.id,
    ...f,
    series: f.series,
    btn_config: f.btn_config,
    has_dial: f.has_dial,
    labels: f.labels,
    led_color: f.led_color,
    button_specs: f.button_specs,
    btn_tl: f.labels[0] || '',
    btn_tr: f.labels[1] || '',
    btn_bl: f.labels[2] || '',
    btn_br: f.labels[3] || ''
  };

  setSync('Guardando…', 'load');
  try {
    if (S.editingId) {
      await DB.updateKeypad(S.editingId, f);
      toast('Keypad actualizado');
    } else {
      payload.position_order = (S.keypads.reduce((m, k) => Math.max(m, k.position_order || 0), 0) || 0) + 1;
      await DB.createKeypads([payload]);
      toast('Keypad agregado al proyecto');
    }
    resetForm();
    await loadKeypads();
  } catch (e) {
    handleDbError('No se pudo guardar', e);
    setSync('Error al guardar', 'err');
  }
}

function editKeypad(id) {
  const kp = S.keypads.find(k => k.id === id);
  if (!kp) return;
  S.editingId = kp.id;
  $('editorTitle').textContent = 'Editando · ' + kp.name;
  $('btnSaveKp').textContent = 'Actualizar keypad';
  $('btnCancelEdit').classList.remove('hidden');
  $('kpName').value = kp.name || '';
  $('kpLocation').value = kp.location || '';
  $('kpColor').value = kp.color || 'snow-white';
  if ($('kpSeries')) $('kpSeries').value = kp.series || 'metropolitan';
  syncSeriesUI(kp.series || 'metropolitan', Number(kp.btn_config) || 4,
    kp.has_dial === undefined ? true : !!kp.has_dial);
  const L5 = kpLabels(kp);
  [1, 2, 3, 4, 5, 6].forEach(i => { if ($('btn' + i)) $('btn' + i).value = L5[i - 1] || ''; });
  if ($('kpLed')) $('kpLed').value = kp.led_color || 'warm';
  [1, 2, 3, 4, 5, 6].forEach(i => {
    const sp = specOf(kp, i - 1) || {};
    if ($('ico' + i)) $('ico' + i).value = sp.icon || 'none';
    if ($('aln' + i)) $('aln' + i).value = sp.align || 'center';
  });
  updateCounters();
  syncKeyCards();
  const chipP = $('prevChipPhoto');
  if (chipP) {
    const geoP = (typeof GEO_OF === 'function') ? GEO_OF($('kpSeries').value, Number($('kpCfg').value) || 4, $('kpDial') ? $('kpDial').checked : false) : 'metro6';
    chipP.textContent = geoP ? 'Render oficial Savant · color de paleta' : 'Vista 1:1 a escala real · medidas Savant';
  }
  updatePreview();
  refreshProject();
  $('kpName').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function deleteKeypad(id) {
  const kp = S.keypads.find(k => k.id === id);
  const ok = await confirmDialog(`¿Eliminar "${kp?.name || 'keypad'}" del proyecto?`, { title: 'Eliminar keypad' });
  if (!ok) return;
  try {
    await DB.deleteKeypad(id);
    if (S.editingId === id) resetForm();
    toast('Keypad eliminado');
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo eliminar', e); }
}

async function duplicateCurrentKeypad() {
  const f = currentFormData();
  if (!f.name) { toast('Escribe primero el nombre del keypad a duplicar', 'err'); return; }
  const row = {
    project_id: S.currentProjectId, user_id: S.user.id,
    ...f, name: f.name + ' (copia)',
    position_order: (S.keypads.reduce((m, k) => Math.max(m, k.position_order || 0), 0) || 0) + 1
  };
  try {
    await DB.createKeypads([row]);
    toast('Keypad duplicado');
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo duplicar', e); }
}

async function moveKeypad(id, dir) {
  const idx = S.keypads.findIndex(k => k.id === id);
  const j = idx + dir;
  if (idx < 0 || j < 0 || j >= S.keypads.length) return;
  const a = S.keypads[idx], b = S.keypads[j];
  const oa = a.position_order ?? idx + 1, ob = b.position_order ?? j + 1;
  try {
    await DB.updateKeypad(a.id, { position_order: ob });
    await DB.updateKeypad(b.id, { position_order: oa });
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo reordenar', e); }
}

function resetForm() {
  S.editingId = null;
  $('editorTitle').textContent = 'Nuevo keypad ' + seriesOf(($('kpSeries')||{}).value || 'metropolitan').name;
  $('btnSaveKp').textContent = 'Guardar en el proyecto';
  $('btnCancelEdit').classList.add('hidden');
  ['kpName', 'kpLocation'].forEach(id => { if ($(id)) $(id).value = ''; });
  for (let i = 1; i <= 6; i++) {
    if ($('btn' + i)) $('btn' + i).value = '';
    if ($('ico' + i)) $('ico' + i).value = 'none';
    if ($('aln' + i)) $('aln' + i).value = 'center';
  }
  updatePreview();
  refreshProject();
}

/* --------------------------- lista --------------------------- */
function kpMatchesFilter(kp, q) {
  if (!q) return true;
  const hay = [kp.name, kp.location, ...kpLabels(kp)].join(' ').toLowerCase();
  return hay.includes(q);
}

function renderKeypadList() {
  const q = ($('kpSearch')?.value || '').trim().toLowerCase();
  const list = $('keypadList');
  const all = S.keypads;
  const filtered = all.filter(k => kpMatchesFilter(k, q));

  $('kpCount').textContent = all.length;
  $('statTotal').textContent = all.length;
  const empties = all.reduce((n, k) => n + kpLabels(k).filter(v => !String(v || '').trim()).length, 0);
  $('statEmpty').textContent = empties;
  $('statArea').textContent = `${nf(S.keypads.reduce((a, k) => { const g = faceGeom(k.series || 'metropolitan', Number(k.btn_config) || 4, null, k.has_dial); return a + g.n * g.w * g.h; }, 0), 0)} mm²`;

  if (!all.length) {
    list.innerHTML = `<div class="empty">
      Aún no hay keypads en este proyecto.<br>
      <span style="color:#a8b0ba">Configura el primero a la izquierda o genera un lote.</span>
    </div>`;
    return;
  }
  if (!filtered.length) {
    list.innerHTML = `<div class="empty">Sin resultados para “${escapeHtml(q)}”.</div>`;
    return;
  }

  list.innerHTML = filtered.map(kp => {
    const idx = all.indexOf(kp) + 1;
    const thumb = productRender(kp, { night: false, thumb: true });
    return `<div class="kp-row ${S.editingId === kp.id ? 'is-active' : ''}" onclick="editKeypad('${kp.id}')">
      <div class="kp-thumb">${thumb}</div>
      <div style="min-width:0">
        <div class="kp-name"><span class="idx">${String(idx).padStart(2, '0')}</span><span class="nm">${escapeHtml(kp.name)}</span></div>
        <div class="kp-meta">${escapeHtml(kp.location || 'Sin ubicación')} · ${escapeHtml(FINISH_LABEL[kp.color] || kp.color)} · ${seriesOf(kp.series).name} ${Number(kp.btn_config) || 4}B${kp.has_dial ? ' + dial' : ''}</div>
        <div class="kp-labels">${kpLabels(kp).map(v => escapeHtml(v || '—')).join(' · ')}</div>
      </div>
      <div class="kp-actions" onclick="event.stopPropagation()">
        <button class="icon-btn" title="Subir" onclick="moveKeypad('${kp.id}',-1)">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m6 15 6-6 6 6"/></svg></button>
        <button class="icon-btn" title="Bajar" onclick="moveKeypad('${kp.id}',1)">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m6 9 6 6 6-6"/></svg></button>
        <button class="icon-btn danger" title="Eliminar" onclick="deleteKeypad('${kp.id}')">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button>
      </div>
    </div>`;
  }).join('');
}

/* ---------------------------------------------------------------------
   10. CREACIÓN POR LOTE E IMPORTACIÓN CSV
   ------------------------------------------------------------------ */
function openBulkDialog() {
  fillBulkSelectors();
  openModal('bulkModal');
}

function fillBulkSelectors() {
  const sSeries = $('bulkSeries'), sCfg = $('bulkCfg');
  if (!sSeries || sSeries.dataset.filled) { onBulkLayoutChange(); return; }
  sSeries.innerHTML = SERIES_KEYS.map(k => `<option value="${k}">${SERIES[k].name}</option>`).join('');
  sSeries.value = ($('kpSeries') || {}).value || 'metropolitan';
  sSeries.dataset.filled = '1';
  onBulkLayoutChange();
}

function onBulkSeriesChange() { onBulkLayoutChange(); }

function onBulkLayoutChange() {
  const sSeries = $('bulkSeries'), sCfg = $('bulkCfg'), line = $('bulkDialLine'), dial = $('bulkDial');
  if (!sSeries || !sCfg) return;
  const SR = seriesOf(sSeries.value);
  const previo = Number(sCfg.value) || 4;
  const quiero = SR.configs.includes(previo) ? previo : SR.configs[0];
  sCfg.innerHTML = SR.configs.map(n => `<option value="${n}">${n} botones</option>`).join('');
  sCfg.value = String(quiero);
  const canDial = !!SR.dial && quiero === 4;
  if (dial) { dial.checked = canDial && dial.checked; dial.disabled = !canDial; }
  if (line) line.style.display = canDial ? '' : 'none';
}

function parseTemplateLines(raw) {
  return raw.split('\n').map(l => l.trim()).filter(Boolean)
    .map(l => l.split(/[,;\t]/).map(c => c.trim()));
}

async function runBulkCreate() {
  const count = Math.max(1, Math.min(60, parseInt($('bulkCount').value, 10) || 1));
  const start = Math.max(1, parseInt($('bulkStart').value, 10) || 1);
  const prefix = ($('bulkPrefix').value || 'KP').trim();
  const color = $('bulkColor').value;
  const sets = parseTemplateLines($('bulkTemplate').value);
  /* el lote tiene su propia serie y configuración: no depende del editor */
  const serieLote = ($('bulkSeries') || {}).value || 'metropolitan';
  const cfgLote = Number(($('bulkCfg') || {}).value) || 4;
  const dialLote = !!($('bulkDial') ? $('bulkDial').checked : false) && dialAllowed(serieLote, cfgLote);

  let pos = (S.keypads.reduce((m, k) => Math.max(m, k.position_order || 0), 0) || 0);
  const rows = [];
  for (let i = 0; i < count; i++) {
    const n = start + i;
    const set = sets.length ? sets[i % sets.length] : [];
    rows.push({
      project_id: S.currentProjectId,
      user_id: S.user.id,
      name: `${prefix} ${String(n).padStart(2, '0')}`,
      location: '',
      color,
      series: serieLote,
      btn_config: cfgLote,
      has_dial: dialLote,
      ...(() => {
        /* de 2 a 6 etiquetas por fila, cada una al tope de SU tecla */
        const serie = serieLote, cfg = cfgLote, d = dialLote;
        const tr = (typeof teclasReales === 'function')
          ? teclasReales({ series: serie, btn_config: cfg, has_dial: d }).teclas : [];
        const limpia = (v, i) => {
          const tope = tr[i] ? limiteTecla(tr[i].ancha) : 12;
          return (typeof etiquetaConTope === 'function')
            ? etiquetaConTope(v, tope)
            : String(v || '').slice(0, tope);
        };
        const llenas = Array.from({ length: cfg }, (_, i) => limpia(set[i] || '', i));
        const seis = llenas.concat(Array(6 - llenas.length).fill(''));
        return { labels: seis, btn_tl: seis[0] || '', btn_tr: seis[1] || '',
                 btn_bl: seis[2] || '', btn_br: seis[3] || '' };
      })(),
      position_order: ++pos
    });
  }
  try {
    await DB.createKeypads(rows);
    closeModal('bulkModal');
    toast(`${rows.length} keypads creados`);
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo crear el lote', e); }
}

function openCsvDialog() { openModal('csvModal'); }

async function runCsvImport() {
  const raw = $('csvInput').value.trim();
  if (!raw) return toast('Pega las filas a importar', 'err');
  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  const sep = (lines[0].match(/\t/) ? '\t' : lines[0].includes(';') ? ';' : ',');
  let pos = (S.keypads.reduce((m, k) => Math.max(m, k.position_order || 0), 0) || 0);
  const rows = [];
  for (const line of lines) {
    const c = line.split(sep).map(x => x.replace(/^"|"$/g, '').trim());
    if (!c[0] || /^nombre$/i.test(c[0])) continue;
    const color = /black|negro/i.test(c[6] || '') ? 'black'
      : /almond|almendra/i.test(c[6] || '') ? 'light-almond' : 'snow-white';
    rows.push({
      project_id: S.currentProjectId,
      user_id: S.user.id,
      name: c[0].slice(0, 60),
      location: (c[1] || '').slice(0, 60),
      btn_tl: formatLabel(c[2] || '').slice(0, LABEL_MAX),
      btn_tr: formatLabel(c[3] || '').slice(0, LABEL_MAX),
      btn_bl: formatLabel(c[4] || '').slice(0, LABEL_MAX),
      btn_br: formatLabel(c[5] || '').slice(0, LABEL_MAX),
      color,
      position_order: ++pos
    });
  }
  if (!rows.length) return toast('No se detectaron filas válidas', 'err');
  try {
    await DB.createKeypads(rows);
    closeModal('csvModal');
    $('csvInput').value = '';
    toast(`${rows.length} keypads importados`);
    await loadKeypads();
  } catch (e) { handleDbError('No se pudo importar', e); }
}

function exportProjectJson() {
  const cur = S.projects.find(p => p.id === S.currentProjectId);
  const data = { app: 'BEAUTOMATION Keypad Studio', version: 2, exported_at: new Date().toISOString(), project: cur, keypads: S.keypads };
  downloadFile(`${slug(cur?.name || 'proyecto')}_keypads.json`, JSON.stringify(data, null, 2), 'application/json');
  toast('Respaldo JSON descargado');
}

function slug(s) {
  return String(s || 'proyecto').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 44) || 'proyecto';
}

function downloadFile(name, content, mime) {
  const blob = new Blob([content], { type: mime + ';charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* --- clic sobre el keypad oficial para editar esa tecla --- */
function wireKeyHits() {
  const host = $('prevHw');
  if (!host) return;
  host.querySelectorAll('.render-hit[data-key]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.key;
      if (k === 'dial') { toast('El dial no lleva grabado: solo se graban las teclas', 'ok'); return; }
      const i = Number(k) + 1;
      document.querySelectorAll('#prevHw .render-hit').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const card = document.querySelector(`[data-kecard="${i}"]`);
      if (card) card.classList.add('is-focus');
      const inp = $('btn' + i);
      if (inp) { inp.focus(); inp.select(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      const lb = document.querySelector(`label[for="btn${i}"]`);
      if (lb) { lb.style.color = 'var(--accent-ink, #8a5b09)'; setTimeout(() => lb.style.color = '', 1200); }
    });
  });
}

/* --- resumen del proyecto: texto + icono por tecla --- */
function renderProjectSummary() {
  const host = $('sumTable');
  if (!host) return;
  const list = (S.keypads || [])
    .filter(k => !S.currentProjectId || k.project_id === S.currentProjectId)
    .slice().sort((a, b) => (a.position_order || 0) - (b.position_order || 0));
  if (!list.length) {
    host.innerHTML = '<div class="sum-empty">Aún no hay keypads en este proyecto. Configura uno y guárdalo para ver aquí el resumen literal de grabado.</div>';
    return;
  }
  host.innerHTML = `<table class="sum-table">
    <thead><tr><th>#</th><th>Keypad / ubicación</th><th>Serie</th><th>Grabado por tecla</th></tr></thead>
    <tbody>${list.map((kp, n) => {
      const SR = seriesOf(kp.series);
      const cfg = Number(kp.btn_config) || 4;
      const labels = kpLabels(kp);
      const cells = labels.map((t, i) => {
        const sp = specOf(kp, i) || {};
        const ic = sp.icon && sp.icon !== 'none' ? (ICONS.find(c => c.k === sp.icon) || {}).n : '';
        return `<span class="sum-key" title="${escapeHtml(ic ? ic + ' + ' : '')}${escapeHtml(t || 'sin grabado')}">
          ${sp.icon && sp.icon !== 'none' ? `<i class="sum-ico">${sp.icon}</i>` : ''}${escapeHtml(t || '—')}</span>`;
      }).join('');
      return `<tr>
        <td class="mono">${String(n + 1).padStart(2, '0')}</td>
        <td><b>${escapeHtml(kp.name)}</b><span class="sum-loc">${escapeHtml(kp.location || 'Sin ubicación')}</span></td>
        <td>${escapeHtml(SR.name)} · ${cfg}${kp.has_dial ? ' + dial' : ''}</td>
        <td><div class="sum-keys">${cells}</div></td>
      </tr>`;
    }).join('')}</tbody></table>`;
}

/* --- alineación del grabado (izquierda / centro / derecha) --- */
function setAlign(i, align) {
  const card = document.querySelector(`[data-kecard="${i}"]`);
  if (card) card.querySelectorAll('.aln button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.aln === align)));
  updatePreview();
}

/* --- tarjetas visuales de serie (fotos oficiales Savant) --- */
function buildSwatches() {
  const host = document.querySelector('.swatches');
  if (!host || host.dataset.built === '1') return;
  const hex = { 'snow-white': '#F7F7F7', 'light-almond': '#EAE0D0', 'space-gray': '#5C6066', 'black': '#1A1A1A',
    'brushed-black': '#2B2D2F', 'brushed-aluminum': '#D4D7D9', 'brushed-bronze': '#6E5844',
    'brushed-brass': '#C5A869', 'nickel': '#B8B5AD' };
  host.innerHTML = Object.keys(hex).map(k =>
    `<button class="swatch" data-finish="${k}" style="background:${hex[k]}" aria-pressed="false" onclick="onFinishSelect('${k}')" title="${FINISH_LABEL[k] || k}" aria-label="${FINISH_LABEL[k] || k}"></button>`
  ).join('');
  host.dataset.built = '1';
}

function renderSeriesCards() {
  const host = $('seriesCards');
  if (!host || typeof seriesCard !== 'function') return;
  const cur = ($('kpSeries') || {}).value || 'metropolitan';
  host.innerHTML = ['ascend', 'metropolitan', 'echo'].map(k => seriesCard(k, { active: k === cur, cfg: k === 'ascend' ? 4 : 6 })).join('');
  host.querySelectorAll('[data-series]').forEach(btn => {
    btn.addEventListener('click', () => {
      if ($('kpSeries')) $('kpSeries').value = btn.dataset.series;
      onSeriesChange();
    });
  });
}

function refreshProject() {
  buildSwatches();
  renderKeypadList();
  renderProjectSummary();
  renderSeriesCards();
}

/* --- proyectos: sin "Proyecto principal" vacío heredado y sin borrar el último --- */
/* Quita los proyectos heredados llamados "Proyecto principal" que quedaron vacíos.
   Nunca deja la app sin proyecto si había al menos uno válido. */
async function purgeLegacyProjects(list) {
  const legacy = (p) => /^proyecto\s+principal$/i.test((p.name || '').trim());
  const del = (list || []).filter(legacy);
  const keep = (list || []).filter(p => !legacy(p));
  if (!del.length) return list || [];
  if (!keep.length) return list || [];            /* solo quedan heredados: no borrar nada */

  /* ¿tienen keypads? */
  const ocupados = new Set();
  if (S.mode === 'cloud') {
    const { data, error } = await S.sb.from('keypads').select('project_id');
    if (!error) (data || []).forEach(k => ocupados.add(k.project_id));
  } else {
    LS.read().keypads.forEach(k => ocupados.add(k.project_id));
  }
  const vacios = del.filter(p => !ocupados.has(p.id)).map(p => p.id);
  const conUso = del.filter(p => ocupados.has(p.id));
  S._purge = (S._purge || []).concat(vacios);
  return keep.concat(conUso);
}

/* Borra de verdad (nube/local) los proyectos heredados marcados por purgeLegacyProjects */
async function flushLegacyProjects() {
  const ids = S._purge || []; S._purge = [];
  for (const id of ids) {
    try {
      if (S.mode === 'cloud') await DB.deleteProject(id);
      else {
        const st = JSON.parse(localStorage.getItem(CFG.storeLocal) || '{}');
        st.projects = (st.projects || []).filter(x => x.id !== id);
        localStorage.setItem(CFG.storeLocal, JSON.stringify(st));
      }
    } catch (e) { /* silencioso: si falla RLS no se bloquea la app */ }
  }
}

async function ensureUsableProject() {
  await flushLegacyProjects();
}

/* Devuelve un proyecto utilizable; si no hay ninguno, crea el primero con nombre del usuario */
async function getOrCreateProjectId() {
  if (S.currentProjectId && (S.projects || []).some(p => p.id === S.currentProjectId)) return S.currentProjectId;
  if (S.projects && S.projects.length) { S.currentProjectId = S.projects[0].id; return S.currentProjectId; }
  const p = await DB.createProject('Mi primer proyecto');
  S.projects = [p];
  S.currentProjectId = p.id;
  renderProjectSelector();
  return p.id;
}

/* Estado sin proyectos: el selector lo refleja en vez de mostrar uno falso */
function renderEmptyProjectState() {
  const sel = $('projectSelector');
  if (sel) sel.innerHTML = '<option value="">Sin proyectos</option>';
  const t = $('projectTitle');
  if (t) t.textContent = 'Sin proyectos';
  S.keypads = [];
  refreshProject();
  updateProductionSummary();
}

async function guardDeleteProject() {
  if ((S.projects || []).length <= 1) {
    toast('Necesitas al menos un proyecto: crea otro antes de borrar este', 'err');
    return false;
  }
  return true;
}
