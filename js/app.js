/* =========================================================
   CyberKavach — Main app (pages + navigation)
   ---------------------------------------------------------
   Single-page app: the part after # in the URL decides which
   page is shown, e.g.  #/check  #/report  #/learn/upi
   ========================================================= */

/* ---------- tiny helpers ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const view = () => document.getElementById('view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STATUSES = ['submitted', 'under_review', 'in_progress', 'resolved', 'closed'];
const CATEGORIES = ['upi', 'banking', 'phishing', 'otp', 'job', 'shopping', 'impersonation', 'social', 'other'];

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const fmtDate = iso => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString(LANG === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};
const fmtDateTime = iso => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString(LANG === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};
const statusBadge = s => `<span class="badge st-${esc(s)}">${esc(t('status_' + s))}</span>`;
const moduleById = id => MODULES.find(m => m.id === id);

function toast(msg, kind = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.setAttribute('role', 'status');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2800);
}

/* ---------- learner (for quiz progress) ---------- */
function getLearner() { try { return JSON.parse(localStorage.getItem('ck_learner')); } catch (e) { return null; } }
function setLearner(name) {
  const l = { id: 'L-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name };
  localStorage.setItem('ck_learner', JSON.stringify(l));
  return l;
}

/* ---------- state shared between pages ---------- */
let lastCheck = null;    // checker result → used to pre-fill the report form

/* =========================================================
   ROUTER
   ========================================================= */
const routes = [
  [/^#?\/?$/, renderHome, 'home'],
  [/^#\/check$/, renderCheck, 'check'],
  [/^#\/report$/, renderReport, 'report'],
  [/^#\/track(?:\/([\w-]+))?$/, renderTrack, 'track'],
  [/^#\/learn$/, renderLearn, 'learn'],
  [/^#\/learn\/(\w+)$/, renderModule, 'learn'],
  [/^#\/quiz\/(\w+)$/, renderQuiz, 'learn'],
  [/^#\/progress$/, renderProgress, 'learn'],
  [/^#\/admin$/, renderAdmin, 'admin'],
  [/^#\/admin\/([\w-]+)$/, renderAdminReport, 'admin']
];

async function router() {
  const hash = location.hash || '#/';
  for (const [re, fn, nav] of routes) {
    const m = hash.match(re);
    if (!m) continue;
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === nav));
    closeMenu();
    view().innerHTML = `<div class="loading">${t('loading')}</div>`;
    try { await fn(...m.slice(1)); }
    catch (e) {
      console.error(e);
      view().innerHTML = `<div class="card alert error">${t('error_generic')}<br><small>${esc(e.message)}</small></div>`;
    }
    window.scrollTo(0, 0);
    view().focus({ preventScroll: true });
    return;
  }
  location.hash = '#/';
}

/* =========================================================
   SHELL (header, footer, language)
   ========================================================= */
function applyShellText() {
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('#langBtn').textContent = t('lang_toggle');
  $('#langBtn').setAttribute('lang', LANG === 'en' ? 'hi' : 'en');
  const banner = $('#dbBanner');
  if (DB.mode === 'firebase') { banner.className = 'banner cloud'; banner.textContent = '☁ ' + t('db_cloud'); }
  else if (DB.failed) { banner.className = 'banner warn'; banner.textContent = '⚠ ' + t('db_failed'); }
  else { banner.className = 'banner local'; banner.textContent = 'ℹ ' + t('db_local'); }
}

function closeMenu() { $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }

/* =========================================================
   HOME
   ========================================================= */
async function renderHome() {
  let stats = { checks: 0, reports: 0, attempts: 0 };
  try { stats = await DB.getStats(); } catch (e) { console.warn(e); }

  view().innerHTML = `
  <section class="hero">
    <span class="eyebrow">${t('home_badge')}</span>
    <h1>${t('home_title')}</h1>
    <p>${t('home_sub')}</p>
    <div class="hero-actions">
      <a class="btn primary lg" href="#/check">🔍 ${t('home_cta_check')}</a>
      <a class="btn light lg" href="#/learn">🎓 ${t('home_cta_learn')}</a>
    </div>
  </section>

  <section class="stats">
    <div class="stat"><b>${stats.checks}</b><span>${t('stat_checks')}</span></div>
    <div class="stat"><b>${stats.reports}</b><span>${t('stat_reports')}</span></div>
    <div class="stat"><b>${stats.attempts}</b><span>${t('stat_quizzes')}</span></div>
    <div class="stat"><b>${Checker.RULE_COUNT}</b><span>${t('stat_rules')}</span></div>
  </section>

  <section class="grid3">
    <a class="card feature" href="#/check"><div class="ficon">🔍</div><h3>${t('feat_check_title')}</h3><p>${t('feat_check_desc')}</p></a>
    <a class="card feature" href="#/report"><div class="ficon">📝</div><h3>${t('feat_report_title')}</h3><p>${t('feat_report_desc')}</p></a>
    <a class="card feature" href="#/learn"><div class="ficon">🎓</div><h3>${t('feat_learn_title')}</h3><p>${t('feat_learn_desc')}</p></a>
  </section>

  <section class="card">
    <h2>${t('how_title')}</h2>
    <ol class="steps">
      <li><span>1</span><div><b>${t('how_1_t')}</b><p>${t('how_1')}</p></div></li>
      <li><span>2</span><div><b>${t('how_2_t')}</b><p>${t('how_2')}</p></div></li>
      <li><span>3</span><div><b>${t('how_3_t')}</b><p>${t('how_3')}</p></div></li>
    </ol>
  </section>

  <section class="card helpline">
    <div class="hl-num">1930</div>
    <div>
      <h2>${t('helpline_title')}</h2>
      <p>${t('helpline_text')}</p>
      <a class="btn danger" href="https://cybercrime.gov.in" target="_blank" rel="noopener">${t('open_portal')} ↗</a>
    </div>
  </section>`;
}

/* =========================================================
   FEATURE 1 — SUSPICIOUS CONTENT CHECKER
   ========================================================= */
let checkType = 'auto';

function renderCheck() {
  const types = ['auto', 'link', 'message', 'email'];
  view().innerHTML = `
  <section class="page-head">
    <h1>🔍 ${t('check_title')}</h1>
    <p>${t('check_sub')}</p>
  </section>

  <div class="card">
    <fieldset class="seg">
      <legend>${t('check_type_label')}</legend>
      ${types.map(ty => `
        <label class="seg-opt">
          <input type="radio" name="ctype" value="${ty}" ${ty === checkType ? 'checked' : ''}>
          <span>${t('type_' + ty)}</span>
        </label>`).join('')}
    </fieldset>

    <label for="chkInput" class="field-label">${t('check_input_label')}</label>
    <textarea id="chkInput" rows="6" placeholder="${esc(t('check_placeholder'))}">${esc(lastCheck ? lastCheck.text : '')}</textarea>

    <div class="samples">
      <span>${t('samples_label')}</span>
      ${SAMPLES.map((s, i) => `<button type="button" class="chip" data-sample="${i}">${esc(L(s.label))}</button>`).join('')}
    </div>

    <div class="actions">
      <button class="btn primary lg" id="chkBtn">${t('check_btn')}</button>
      <button class="btn ghost" id="chkClear">${t('check_clear')}</button>
    </div>
  </div>

  <div id="chkResult" aria-live="polite"></div>`;

  const input = $('#chkInput');
  $$('input[name="ctype"]').forEach(r => r.addEventListener('change', e => { checkType = e.target.value; }));
  $$('[data-sample]').forEach(b => b.addEventListener('click', () => {
    input.value = SAMPLES[+b.dataset.sample].text;
    runCheck();
  }));
  $('#chkClear').addEventListener('click', () => { input.value = ''; $('#chkResult').innerHTML = ''; lastCheck = null; input.focus(); });
  $('#chkBtn').addEventListener('click', runCheck);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runCheck(); });

  if (lastCheck) showResult(Checker.analyze(lastCheck.text, checkType, LANG));
}

function runCheck() {
  const text = $('#chkInput').value;
  if (!text.trim()) { toast(t('empty_input'), 'warn'); $('#chkInput').focus(); return; }
  const res = Checker.analyze(text, checkType, LANG);
  lastCheck = res;
  DB.incrementChecks();
  showResult(res);
  $('#chkResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showResult(res) {
  if (!res) return;
  const levelText = t('risk_' + res.level);
  const icon = { none: '✅', low: '🟡', medium: '🟠', high: '🔴' }[res.level];

  const findingsHtml = res.findings.length ? `
    <h3>${t('findings_title')} (${res.findings.length})</h3>
    <ul class="findings">
      ${res.findings.map(f => `
        <li class="finding">
          <span class="pts">+${f.weight}</span>
          <div>
            <b>${esc(L(f.title))}</b>
            <p>${esc(L(f.explain))}</p>
            ${f.detail ? `<code>${esc(f.detail)}</code>` : ''}
          </div>
        </li>`).join('')}
    </ul>` : `<p class="none-text">${t('result_none_text')}</p>`;

  const hl = res.highlightHtml && res.findings.length ? `
    <h3>${t('highlighted_title')}</h3>
    <p class="muted small">${t('hl_hint')}</p>
    <div class="msg-box">${res.highlightHtml}</div>` : '';

  const links = res.urls.length ? `
    <h3>${t('link_analysis')}</h3>
    ${res.urls.map(u => u.ok ? `
      <div class="url-box">
        <code class="url">${esc(u.url)}</code>
        <div>${t('real_owner')}: <b class="owner">${esc(u.domain)}</b></div>
      </div>` : `<div class="url-box">${t('couldnt_parse')} <code>${esc(u.url)}</code></div>`).join('')}` : '';

  const showActions = res.score >= 30 && res.topModule;
  const actions = res.topModule ? `
    <h3>${t('next_steps')}</h3>
    <div class="actions">
      ${showActions ? `<a class="btn danger" href="#/report" id="reportThis">📝 ${t('btn_report_this')}</a>` : ''}
      <a class="btn secondary" href="#/learn/${res.topModule}">🎓 ${t('btn_learn_this')}: ${esc(L(moduleById(res.topModule).title))}</a>
    </div>` : '';

  $('#chkResult').innerHTML = `
  <div class="card result lvl-${res.level}">
    <div class="result-head">
      <div class="verdict">
        <span class="v-icon" aria-hidden="true">${icon}</span>
        <div>
          <div class="v-level">${levelText}</div>
          <div class="muted">${t('risk_score')}: <b>${res.score}</b>/100</div>
        </div>
      </div>
      <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${res.score}" aria-label="${t('risk_score')}">
        <div class="meter-fill" style="width:${Math.max(res.score, 2)}%"></div>
        <div class="meter-marks"><span>0</span><span>30</span><span>60</span><span>100</span></div>
      </div>
    </div>
    ${findingsHtml}
    ${hl}
    ${links}
    ${actions}
    <p class="disclaimer">ⓘ ${t('result_disclaimer')}</p>
  </div>`;
}

/* =========================================================
   FEATURE 2 — FRAUD REPORTING
   ========================================================= */
function compressImage(file, max = 900, quality = 0.6) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = url;
  });
}

function renderReport() {
  const pre = lastCheck && lastCheck.score >= 30 ? lastCheck : null;
  const preCat = pre ? MODULE_TO_CATEGORY[pre.topModule] : '';
  const preDesc = pre ? `[${t('risk_score')}: ${pre.score}/100]\n${pre.text}\n\n` : '';
  const today = new Date().toISOString().slice(0, 10);

  view().innerHTML = `
  <section class="page-head">
    <h1>📝 ${t('report_title')}</h1>
    <p>${t('report_sub')}</p>
  </section>

  <form class="card form" id="reportForm" novalidate>
    ${pre ? `<div class="alert info">ⓘ ${t('prefilled_note')}</div>` : ''}
    <div class="row2">
      <div class="field">
        <label for="rCat">${t('f_category')} <em>*</em></label>
        <select id="rCat" required>
          <option value="">${t('f_select')}</option>
          ${CATEGORIES.map(c => `<option value="${c}" ${c === preCat ? 'selected' : ''}>${t('cat_' + c)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="rDate">${t('f_date')}</label>
        <input type="date" id="rDate" max="${today}" value="${today}">
      </div>
    </div>

    <div class="field">
      <label for="rDesc">${t('f_desc')} <em>*</em></label>
      <textarea id="rDesc" rows="6" required placeholder="${esc(t('f_desc_ph'))}">${esc(preDesc)}</textarea>
    </div>

    <div class="row3">
      <div class="field">
        <label for="rAmount">${t('f_amount')} <small>(${t('f_optional')})</small></label>
        <input type="number" id="rAmount" min="0" step="1" inputmode="numeric" placeholder="0">
      </div>
      <div class="field">
        <label for="rName">${t('f_name')} <small>(${t('f_optional')})</small></label>
        <input type="text" id="rName" autocomplete="name" maxlength="80">
      </div>
      <div class="field">
        <label for="rContact">${t('f_contact')} <small>(${t('f_optional')})</small></label>
        <input type="text" id="rContact" autocomplete="email" maxlength="80">
      </div>
    </div>

    <div class="field">
      <label for="rFile">${t('f_evidence')}</label>
      <input type="file" id="rFile" accept="image/*">
      <small class="muted">${t('f_evidence_hint')}</small>
      <img id="rPreview" class="preview" alt="" hidden>
    </div>

    <div id="rError" class="alert error" role="alert" hidden></div>
    <div class="actions">
      <button type="submit" class="btn primary lg" id="rSubmit">${t('f_submit')}</button>
    </div>
    <p class="muted small">⚠ ${t('urgent_note')}</p>
  </form>`;

  let evidence = null, evidenceName = '';
  $('#rFile').addEventListener('change', async e => {
    const file = e.target.files[0];
    evidence = null; $('#rPreview').hidden = true;
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast(t('err_image'), 'warn'); e.target.value = ''; return; }
    try {
      evidence = await compressImage(file);
      evidenceName = file.name;
      $('#rPreview').src = evidence; $('#rPreview').hidden = false;
    } catch (err) { toast(t('err_image'), 'warn'); }
  });

  $('#reportForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#rError'); err.hidden = true;
    const category = $('#rCat').value;
    const description = $('#rDesc').value.trim();
    if (!category) { err.textContent = t('err_category'); err.hidden = false; $('#rCat').focus(); return; }
    if (description.length < 20) { err.textContent = t('err_desc'); err.hidden = false; $('#rDesc').focus(); return; }

    const btn = $('#rSubmit');
    btn.disabled = true; btn.textContent = t('submitting');
    try {
      const id = await DB.addReport({
        category, description,
        incidentDate: $('#rDate').value,
        amount: Math.max(0, Number($('#rAmount').value) || 0),
        name: $('#rName').value.trim(),
        contact: $('#rContact').value.trim(),
        evidence, evidenceName,
        source: pre ? 'checker' : 'direct',
        riskScore: pre ? pre.score : null
      });
      lastCheck = null;
      showReportSuccess(id);
    } catch (ex) {
      console.error(ex);
      err.textContent = t('error_generic') + ' ' + ex.message; err.hidden = false;
      btn.disabled = false; btn.textContent = t('f_submit');
    }
  });
}

function showReportSuccess(id) {
  view().innerHTML = `
  <div class="card success-card">
    <div class="big-icon">✅</div>
    <h1>${t('report_success_title')}</h1>
    <p>${t('report_success_text')}</p>
    <div class="tracking-id" id="trackId">${esc(id)}</div>
    <div class="actions center">
      <button class="btn secondary" id="copyBtn">📋 ${t('btn_copy')}</button>
      <a class="btn primary" href="#/track/${esc(id)}">${t('btn_track_it')} →</a>
    </div>
    <p class="muted small">⚠ ${t('urgent_note')}</p>
    <a href="#/report" class="link" id="newReport">${t('btn_new_report')}</a>
  </div>`;
  $('#copyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(id); toast(t('copied')); }
    catch (e) { toast(id); }
  });
  $('#newReport').addEventListener('click', e => { e.preventDefault(); renderReport(); });
}

/* =========================================================
   FEATURE 2 — TRACK STATUS (citizen view)
   ========================================================= */
function timelineHtml(report) {
  const flow = ['submitted', 'under_review', 'in_progress', 'resolved'];
  const closed = report.status === 'closed';
  const current = closed ? flow.length : flow.indexOf(report.status);
  return `
  <ol class="timeline ${closed ? 'is-closed' : ''}">
    ${flow.map((s, i) => `
      <li class="${i < current ? 'done' : i === current ? 'current' : ''}">
        <span class="dot">${i < current || (i === current && s === 'resolved') ? '✓' : i + 1}</span>
        <span class="lbl">${t('status_' + s)}</span>
      </li>`).join('')}
    ${closed ? `<li class="current closed"><span class="dot">✕</span><span class="lbl">${t('status_closed')}</span></li>` : ''}
  </ol>`;
}

function notesHtml(report) {
  const notes = (report.notes || []).slice().reverse();
  if (!notes.length) return `<p class="muted">${t('no_notes')}</p>`;
  return `<ul class="notes">${notes.map(n => `
    <li>
      <div class="note-head">${statusBadge(n.status)} <span class="muted small">${fmtDateTime(n.at)}</span></div>
      ${n.text ? `<p>${esc(n.text)}</p>` : ''}
    </li>`).join('')}</ul>`;
}

async function renderTrack(id) {
  view().innerHTML = `
  <section class="page-head">
    <h1>📍 ${t('track_title')}</h1>
    <p>${t('track_sub')}</p>
  </section>
  <form class="card inline-form" id="trackForm">
    <label for="tId" class="sr-only">${t('track_ph')}</label>
    <input id="tId" placeholder="${t('track_ph')}" value="${esc(id || '')}" autocomplete="off" spellcheck="false">
    <button class="btn primary" type="submit">${t('track_btn')}</button>
  </form>
  <div id="trackResult" aria-live="polite"></div>`;

  $('#trackForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#tId').value.trim().toUpperCase();
    if (v) location.hash = '#/track/' + v;
  });

  if (!id) return;
  const box = $('#trackResult');
  box.innerHTML = `<div class="loading">${t('loading')}</div>`;
  const r = await DB.getReport(id);
  if (!r) { box.innerHTML = `<div class="card alert error">${t('track_not_found')}</div>`; return; }

  box.innerHTML = `
  <div class="card">
    <div class="report-head">
      <div><span class="muted small">ID</span><div class="tracking-id sm">${esc(r.id)}</div></div>
      ${statusBadge(r.status)}
    </div>
    <dl class="meta">
      <div><dt>${t('category')}</dt><dd>${t('cat_' + r.category)}</dd></div>
      <div><dt>${t('reported_on')}</dt><dd>${fmtDate(r.createdAt)}</dd></div>
      <div><dt>${t('last_update')}</dt><dd>${fmtDate(r.updatedAt)}</dd></div>
      ${r.amount ? `<div><dt>${t('amount')}</dt><dd>${money(r.amount)}</dd></div>` : ''}
    </dl>
    <h3>${t('timeline_title')}</h3>
    ${timelineHtml(r)}
    <h3>${t('notes_title')}</h3>
    ${notesHtml(r)}
  </div>`;
}

/* =========================================================
   FEATURE 3 — LEARNING
   ========================================================= */
function progressFrom(attempts) {
  const best = {};
  attempts.forEach(a => { best[a.moduleId] = Math.max(best[a.moduleId] ?? 0, a.score); });
  const done = MODULES.filter(m => (best[m.id] ?? 0) >= 2).map(m => m.id);
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.score / a.total, 0) / attempts.length * 100) : 0;
  return { best, done, avg };
}

function nameForm(target) {
  view().innerHTML = `
  <section class="page-head">
    <h1>🎓 ${t('learn_title')}</h1>
    <p>${t('learn_sub')}</p>
  </section>
  <form class="card inline-form" id="nameForm">
    <label for="lName" class="field-label">${t('your_name')}</label>
    <div class="inline-row">
      <input id="lName" placeholder="${esc(t('name_ph'))}" maxlength="40" required autocomplete="name">
      <button class="btn primary" type="submit">${t('start_btn')}</button>
    </div>
  </form>`;
  $('#nameForm').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#lName').value.trim();
    if (!n) return;
    setLearner(n);
    target();
  });
  $('#lName').focus();
}

async function renderLearn() {
  const learner = getLearner();
  if (!learner) return nameForm(renderLearn);
  const attempts = await DB.listAttempts(learner.id);
  const p = progressFrom(attempts);
  const pct = Math.round(p.done.length / MODULES.length * 100);

  view().innerHTML = `
  <section class="page-head">
    <h1>🎓 ${t('learn_title')}</h1>
    <p>${t('learn_sub')}</p>
  </section>

  <div class="card progress-card">
    <div>
      <div class="hello">${t('hello')}, <b>${esc(learner.name)}</b> 👋 <button class="link small" id="switchUser">${t('change_name')}</button></div>
      <div class="bar" aria-label="${t('modules_done')}"><div style="width:${pct}%"></div></div>
      <div class="muted small">${t('modules_done')}: <b>${p.done.length}/${MODULES.length}</b> · ${t('avg_score')}: <b>${p.avg}%</b></div>
    </div>
    <a class="btn secondary" href="#/progress">${t('view_progress')}</a>
  </div>

  <div class="grid-modules">
    ${MODULES.map(m => {
      const done = p.done.includes(m.id);
      return `
      <a class="card module ${done ? 'done' : ''}" href="#/learn/${m.id}">
        <div class="m-top"><span class="m-icon">${m.icon}</span>${done ? `<span class="badge st-resolved">✓ ${t('completed_badge')}</span>` : ''}</div>
        <h3>${esc(L(m.title))}</h3>
        <p>${esc(L(m.summary))}</p>
        <span class="m-cta">${done ? t('module_review') : t('module_start')} →</span>
        ${p.best[m.id] != null ? `<span class="muted small">${t('best_score')}: ${p.best[m.id]}/3</span>` : ''}
      </a>`;
    }).join('')}
  </div>`;

  $('#switchUser').addEventListener('click', () => { localStorage.removeItem('ck_learner'); renderLearn(); });
}

function renderModule(id) {
  const m = moduleById(id);
  if (!m) { location.hash = '#/learn'; return; }
  const flags = m.sim.segments.filter(s => s.flag).length;

  view().innerHTML = `
  <a class="back" href="#/learn">← ${t('back_to_modules')}</a>
  <section class="page-head">
    <h1>${m.icon} ${esc(L(m.title))}</h1>
    <p>${esc(L(m.summary))}</p>
  </section>

  <div class="card">
    <h2>${t('how_it_works')}</h2>
    <p>${esc(L(m.how))}</p>
    <div class="two-col">
      <div class="box red"><h3>🚩 ${t('red_flags')}</h3><ul>${L(m.redFlags).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="box green"><h3>✅ ${t('what_to_do')}</h3><ul>${L(m.whatToDo).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>
  </div>

  <div class="card">
    <h2>🕵️ ${t('sim_title')}</h2>
    <p class="muted">${t('sim_hint')}</p>
    <div class="phone">
      <div class="phone-from">${esc(L(m.sim.from))}</div>
      <div class="bubble">
        ${m.sim.segments.map((s, i) => `<button type="button" class="seg-btn" data-i="${i}">${esc(L(s))}</button>`).join('')}
      </div>
    </div>
    <div class="sim-status"><b>${t('sim_found')}: <span id="simCount">0</span>/${flags}</b>
      <button class="btn ghost small" id="simAll">${t('sim_show_all')}</button></div>
    <ul class="sim-log" id="simLog" aria-live="polite"></ul>
  </div>

  <div class="card center">
    <a class="btn primary lg" href="#/quiz/${m.id}">📝 ${t('take_quiz')} (3)</a>
  </div>`;

  const found = new Set();
  const reveal = (i, silent) => {
    const s = m.sim.segments[i];
    const btn = $(`.seg-btn[data-i="${i}"]`);
    if (s.flag) {
      if (found.has(i)) return;
      found.add(i);
      btn.classList.add('flagged');
      $('#simLog').insertAdjacentHTML('beforeend', `<li class="flag">🚩 <b>“${esc(L(s).trim())}”</b> — ${esc(L(s.flag))}</li>`);
      $('#simCount').textContent = found.size;
      if (found.size === flags && !silent) toast(t('sim_all_found'));
    } else if (!silent) {
      btn.classList.add('normal');
      toast(t('sim_normal'), 'info');
    }
  };
  $$('.seg-btn').forEach(b => b.addEventListener('click', () => reveal(+b.dataset.i)));
  $('#simAll').addEventListener('click', () => m.sim.segments.forEach((_, i) => reveal(i, true)));
}

async function renderQuiz(id) {
  const m = moduleById(id);
  if (!m) { location.hash = '#/learn'; return; }
  const learner = getLearner();
  if (!learner) return nameForm(() => renderQuiz(id));

  let qi = 0, score = 0;
  const total = m.quiz.length;

  const draw = () => {
    const q = m.quiz[qi];
    view().innerHTML = `
    <a class="back" href="#/learn/${m.id}">← ${t('back_to_lesson')}</a>
    <div class="card quiz">
      <div class="quiz-top">
        <span class="muted">${m.icon} ${esc(L(m.title))} · ${t('quiz_q_of', { n: qi + 1, total })}</span>
        <div class="bar"><div style="width:${(qi / total) * 100}%"></div></div>
      </div>
      <h2 id="qText">${esc(L(q.q))}</h2>
      <div class="options" role="group" aria-labelledby="qText">
        ${L(q.options).map((o, i) => `<button type="button" class="option" data-i="${i}">${esc(o)}</button>`).join('')}
      </div>
      <div id="qFeedback" aria-live="polite"></div>
    </div>`;

    $$('.option').forEach(b => b.addEventListener('click', () => {
      const pick = +b.dataset.i;
      const ok = pick === q.answer;
      if (ok) score++;
      $$('.option').forEach(x => {
        x.disabled = true;
        if (+x.dataset.i === q.answer) x.classList.add('right');
        else if (+x.dataset.i === pick) x.classList.add('wrong');
      });
      const last = qi === total - 1;
      $('#qFeedback').innerHTML = `
        <div class="alert ${ok ? 'success' : 'error'}"><b>${ok ? t('quiz_correct') : t('quiz_wrong')}</b> ${esc(L(q.explain))}</div>
        <div class="actions"><button class="btn primary" id="qNext">${last ? t('quiz_finish') : t('quiz_next')} →</button></div>`;
      $('#qNext').focus();
      $('#qNext').addEventListener('click', () => { if (last) finish(); else { qi++; draw(); } });
    }));
  };

  const finish = async () => {
    view().innerHTML = `<div class="loading">${t('loading')}</div>`;
    try {
      await DB.addAttempt({ learnerId: learner.id, learnerName: learner.name, moduleId: m.id, score, total });
    } catch (e) { console.error(e); toast(t('error_generic'), 'warn'); }
    const pass = score >= 2;
    view().innerHTML = `
    <div class="card success-card">
      <div class="big-icon">${score === total ? '🏆' : pass ? '🎉' : '💪'}</div>
      <h1>${t('quiz_result', { score, total })}</h1>
      <p>${pass ? t('quiz_pass') : t('quiz_fail')}</p>
      <div class="actions center">
        <button class="btn secondary" id="retry">↻ ${t('quiz_retry')}</button>
        <a class="btn primary" href="#/learn">${t('back_to_modules')}</a>
        <a class="btn ghost" href="#/progress">${t('view_progress')}</a>
      </div>
    </div>`;
    $('#retry').addEventListener('click', () => renderQuiz(id));
  };

  draw();
}

async function renderProgress() {
  const learner = getLearner();
  if (!learner) return nameForm(renderProgress);
  const attempts = await DB.listAttempts(learner.id);
  const p = progressFrom(attempts);
  const pct = Math.round(p.done.length / MODULES.length * 100);

  view().innerHTML = `
  <a class="back" href="#/learn">← ${t('back_to_modules')}</a>
  <section class="page-head"><h1>📊 ${t('progress_title')}</h1><p>${esc(learner.name)}</p></section>

  ${p.done.length === MODULES.length ? `<div class="card champion">🏆 ${t('champion')}</div>` : ''}

  <section class="stats">
    <div class="stat"><b>${p.done.length}/${MODULES.length}</b><span>${t('modules_done')}</span></div>
    <div class="stat"><b>${pct}%</b><span>${t('modules_done')} %</span></div>
    <div class="stat"><b>${p.avg}%</b><span>${t('avg_score')}</span></div>
    <div class="stat"><b>${attempts.length}</b><span>${t('stat_quizzes')}</span></div>
  </section>

  <div class="card">
    <div class="module-progress">
      ${MODULES.map(m => `
        <div class="mp-row">
          <span>${m.icon} ${esc(L(m.title))}</span>
          <span>${p.done.includes(m.id) ? `<span class="badge st-resolved">✓ ${t('completed_badge')}</span>` : p.best[m.id] != null ? `${p.best[m.id]}/3` : '—'}</span>
        </div>`).join('')}
    </div>
  </div>

  <div class="card">
    <h2>${t('history_title')}</h2>
    ${attempts.length ? `
    <div class="table-wrap"><table>
      <thead><tr><th>${t('th_module')}</th><th>${t('th_score')}</th><th>${t('th_date')}</th></tr></thead>
      <tbody>${attempts.map(a => `
        <tr><td>${esc(L(moduleById(a.moduleId)?.title))}</td>
            <td><b class="${a.score >= 2 ? 'ok' : 'bad'}">${a.score}/${a.total}</b></td>
            <td>${fmtDateTime(a.at)}</td></tr>`).join('')}
      </tbody></table></div>` : `<p class="muted">${t('no_history')}</p>`}
  </div>`;
}

/* =========================================================
   FEATURE 2 — ADMIN DASHBOARD (authorised reviewers)
   NOTE: passcode login is for the hackathon demo only.
   ========================================================= */
const isAdmin = () => sessionStorage.getItem('ck_admin') === '1';
let adminFilter = { status: '', category: '', q: '' };

function adminLogin(after) {
  view().innerHTML = `
  <section class="page-head"><h1>🔐 ${t('admin_title')}</h1><p>${t('admin_login_sub')}</p></section>
  <form class="card inline-form" id="loginForm">
    <label for="pass" class="field-label">${t('passcode')}</label>
    <div class="inline-row">
      <input type="password" id="pass" autocomplete="current-password" required>
      <button class="btn primary" type="submit">${t('login_btn')}</button>
    </div>
    <div id="loginErr" class="alert error" role="alert" hidden>${t('wrong_pass')}</div>
    <p class="muted small">${t('demo_pass_hint')}</p>
  </form>`;
  $('#pass').focus();
  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    if ($('#pass').value === window.ADMIN_PASSCODE) { sessionStorage.setItem('ck_admin', '1'); after(); }
    else { $('#loginErr').hidden = false; $('#pass').select(); }
  });
}

async function renderAdmin() {
  if (!isAdmin()) return adminLogin(renderAdmin);
  const reports = await DB.listReports();

  const counts = Object.fromEntries(STATUSES.map(s => [s, reports.filter(r => r.status === s).length]));
  const byCat = CATEGORIES.map(c => [c, reports.filter(r => r.category === c).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...byCat.map(x => x[1]));
  const lost = reports.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  view().innerHTML = `
  <section class="page-head row-between">
    <div><h1>🛡️ ${t('admin_title')}</h1></div>
    <div class="actions">
      <button class="btn ghost small" id="seedBtn">${t('load_demo')}</button>
      <button class="btn ghost small" id="csvBtn">⬇ ${t('export_csv')}</button>
      <button class="btn ghost small" id="logoutBtn">${t('logout')}</button>
    </div>
  </section>

  <section class="stats five">
    <div class="stat"><b>${reports.length}</b><span>${t('total')}</span></div>
    ${STATUSES.slice(0, 4).map(s => `<button class="stat st-filter ${adminFilter.status === s ? 'on' : ''}" data-status="${s}"><b>${counts[s]}</b><span>${t('status_' + s)}</span></button>`).join('')}
  </section>

  <div class="two-col">
    <div class="card">
      <h3>${t('by_category')}</h3>
      <div class="bars">
        ${byCat.map(([c, n]) => `
          <div class="bar-row"><span>${t('cat_' + c)}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${(n / maxCat) * 100}%"></div></div><b>${n}</b></div>`).join('') || `<p class="muted">${t('no_reports')}</p>`}
      </div>
    </div>
    <div class="card money-card">
      <h3>${t('money_lost')}</h3>
      <div class="money-big">${money(lost)}</div>
      <p class="muted small">${counts.closed} ${t('status_closed').toLowerCase()} · ${counts.resolved} ${t('status_resolved').toLowerCase()}</p>
    </div>
  </div>

  <div class="card">
    <div class="filters">
      <label>${t('filter_status')}
        <select id="fStatus"><option value="">${t('all')}</option>${STATUSES.map(s => `<option value="${s}" ${adminFilter.status === s ? 'selected' : ''}>${t('status_' + s)}</option>`).join('')}</select>
      </label>
      <label>${t('filter_category')}
        <select id="fCat"><option value="">${t('all')}</option>${CATEGORIES.map(c => `<option value="${c}" ${adminFilter.category === c ? 'selected' : ''}>${t('cat_' + c)}</option>`).join('')}</select>
      </label>
      <label class="grow">&nbsp;<input id="fQ" type="search" placeholder="${esc(t('search_ph'))}" value="${esc(adminFilter.q)}"></label>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>${t('th_id')}</th><th>${t('th_date')}</th><th>${t('th_category')}</th><th>${t('th_amount')}</th><th>${t('th_status')}</th><th></th></tr></thead>
        <tbody id="rows"></tbody>
      </table>
    </div>
  </div>`;

  const drawRows = () => {
    const q = adminFilter.q.toLowerCase();
    const list = reports.filter(r =>
      (!adminFilter.status || r.status === adminFilter.status) &&
      (!adminFilter.category || r.category === adminFilter.category) &&
      (!q || r.id.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q) || (r.name || '').toLowerCase().includes(q)));
    $('#rows').innerHTML = list.length ? list.map(r => `
      <tr>
        <td><code>${esc(r.id)}</code></td>
        <td>${fmtDate(r.createdAt)}</td>
        <td>${t('cat_' + r.category)}</td>
        <td>${r.amount ? money(r.amount) : '—'}</td>
        <td>${statusBadge(r.status)}</td>
        <td><a class="btn small secondary" href="#/admin/${esc(r.id)}">${t('open_btn')}</a></td>
      </tr>`).join('') : `<tr><td colspan="6" class="muted center">${t('no_reports')}</td></tr>`;
  };
  drawRows();

  $('#fStatus').addEventListener('change', e => { adminFilter.status = e.target.value; renderAdmin(); });
  $('#fCat').addEventListener('change', e => { adminFilter.category = e.target.value; drawRows(); });
  $('#fQ').addEventListener('input', e => { adminFilter.q = e.target.value; drawRows(); });
  $$('.st-filter').forEach(b => b.addEventListener('click', () => {
    adminFilter.status = adminFilter.status === b.dataset.status ? '' : b.dataset.status; renderAdmin();
  }));
  $('#logoutBtn').addEventListener('click', () => { sessionStorage.removeItem('ck_admin'); location.hash = '#/'; });
  $('#seedBtn').addEventListener('click', async () => { await DB.seedDemo(); toast(t('demo_loaded')); renderAdmin(); });
  $('#csvBtn').addEventListener('click', () => exportCsv(reports));
}

function exportCsv(reports) {
  const cols = ['id', 'createdAt', 'category', 'status', 'amount', 'incidentDate', 'name', 'contact', 'description'];
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.join(','), ...reports.map(r => cols.map(c => cell(r[c])).join(','))].join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `cyberkavach-reports-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function renderAdminReport(id) {
  if (!isAdmin()) return adminLogin(() => renderAdminReport(id));
  const r = await DB.getReport(id);
  if (!r) { view().innerHTML = `<a class="back" href="#/admin">← ${t('back')}</a><div class="card alert error">${t('track_not_found')}</div>`; return; }
  const ev = typeof r.evidence === 'string' && r.evidence.startsWith('data:image/') ? r.evidence : null;

  view().innerHTML = `
  <a class="back" href="#/admin">← ${t('back')}</a>
  <div class="card">
    <div class="report-head">
      <div><span class="muted small">ID</span><div class="tracking-id sm">${esc(r.id)}</div></div>
      ${statusBadge(r.status)}
    </div>
    <dl class="meta">
      <div><dt>${t('category')}</dt><dd>${t('cat_' + r.category)}</dd></div>
      <div><dt>${t('f_date')}</dt><dd>${fmtDate(r.incidentDate)}</dd></div>
      <div><dt>${t('reported_on')}</dt><dd>${fmtDateTime(r.createdAt)}</dd></div>
      <div><dt>${t('amount')}</dt><dd>${r.amount ? money(r.amount) : '—'}</dd></div>
      <div><dt>${t('reporter')}</dt><dd>${esc(r.name) || `<span class="muted">${t('anonymous')}</span>`}</dd></div>
      <div><dt>${t('contact')}</dt><dd>${esc(r.contact) || `<span class="muted">${t('anonymous')}</span>`}</dd></div>
      ${r.riskScore != null ? `<div><dt>${t('risk_score')}</dt><dd>${r.riskScore}/100</dd></div>` : ''}
    </dl>
    <h3>${t('description')}</h3>
    <div class="msg-box">${esc(r.description)}</div>
    <h3>${t('evidence')}</h3>
    ${ev ? `<a href="${ev}" target="_blank" rel="noopener"><img class="evidence" src="${ev}" alt="${esc(r.evidenceName || t('evidence'))}"></a>` : `<p class="muted">${t('no_evidence')}</p>`}
  </div>

  <div class="two-col">
    <form class="card" id="updForm">
      <h3>${t('update_title')}</h3>
      <div class="field">
        <label for="uStatus">${t('new_status')}</label>
        <select id="uStatus">${STATUSES.map(s => `<option value="${s}" ${s === r.status ? 'selected' : ''}>${t('status_' + s)}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label for="uNote">${t('note_label')}</label>
        <textarea id="uNote" rows="4" placeholder="${esc(t('note_ph'))}" maxlength="600"></textarea>
      </div>
      <div class="actions"><button class="btn primary" type="submit" id="uSave">${t('save_update')}</button></div>
    </form>
    <div class="card">
      <h3>${t('timeline_title')}</h3>
      ${timelineHtml(r)}
      <h3>${t('notes_title')}</h3>
      ${notesHtml(r)}
    </div>
  </div>`;

  $('#updForm').addEventListener('submit', async e => {
    e.preventDefault();
    const status = $('#uStatus').value, note = $('#uNote').value.trim();
    if (status === r.status && !note) { toast(t('err_note'), 'warn'); return; }
    $('#uSave').disabled = true;
    try { await DB.updateReport(r.id, { status, note }); toast(t('saved')); renderAdminReport(r.id); }
    catch (ex) { console.error(ex); toast(t('error_generic'), 'warn'); $('#uSave').disabled = false; }
  });
}

/* =========================================================
   START
   ========================================================= */
(async function start() {
  setLang(LANG);
  await DB.init();
  applyShellText();

  $('#langBtn').addEventListener('click', () => {
    setLang(LANG === 'en' ? 'hi' : 'en');
    applyShellText();
    router();
  });
  $('#menuBtn').addEventListener('click', () => {
    const open = $('#nav').classList.toggle('open');
    $('#menuBtn').setAttribute('aria-expanded', String(open));
  });

  window.addEventListener('hashchange', router);
  router();
})();
