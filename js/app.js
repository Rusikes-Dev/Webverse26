/* =========================================================
   CyberKavach — Main app (pages + navigation)
   ---------------------------------------------------------
   Single-page app: the part after # in the URL decides which
   page is shown, e.g.  #/check  #/report  #/learn/upi
   Data always goes through DB.* (db.js) and the checker
   through Checker.* (rules.js) — nothing here is hard-coded.
   ========================================================= */

/* ---------- tiny helpers ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const view = () => document.getElementById('view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const STATUSES = ['submitted', 'under_review', 'in_progress', 'resolved', 'closed', 'cleared'];
const VERDICTS = ['suspicious', 'legitimate', 'inconclusive'];
const CATEGORIES = ['upi', 'banking', 'phishing', 'otp', 'job', 'shopping', 'impersonation', 'social', 'other'];
const FLOW = ['submitted', 'under_review', 'in_progress', 'resolved'];

const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const locale = () => (LANG === 'hi' ? 'hi-IN' : 'en-IN');
const fmtDate = iso => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d) ? '—' : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
};
const fmtDateTime = iso => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d) ? '—' : d.toLocaleString(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
};
const statusBadge = (s, cls = '') => `<span class="badge st-${esc(s)} ${cls}">${esc(t('status_' + s))}</span>`;
const moduleById = id => MODULES.find(m => m.id === id);
const scamIcon = id => icon(SCAM_ICON[id] || 'other');

// plural-aware text: uses key_one when n === 1 and that key exists
function tp(key, n, vars = {}) {
  const k = n === 1 && (I18N[LANG][key + '_one'] || I18N.en[key + '_one']) ? key + '_one' : key;
  return t(k, { n, ...vars });
}

function toast(msg, kind = 'ok') {
  const el = document.createElement('div');
  el.className = `toast t-${kind}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `${icon(kind === 'ok' ? 'check' : kind === 'warn' ? 'alert' : 'info')}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2800);
}

/* ---------- tooltip for highlighted phrases (keyboard + touch friendly) ---------- */
function setupTooltips() {
  const tip = $('#tip');
  let current = null;
  const show = el => {
    current = el;
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    el.setAttribute('aria-describedby', 'tip');
    const r = el.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = Math.min(Math.max(8, r.left), window.innerWidth - tw - 8);
    let top = r.top - th - 8;
    if (top < 70) top = r.bottom + 8;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  };
  const hide = () => { if (current) current.removeAttribute('aria-describedby'); current = null; tip.hidden = true; };
  document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); if (el) show(el); else if (current && !current.contains(e.target)) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) show(el); else hide(); });
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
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
  [/^#\/review$/, renderReviewRequest, 'check'],
  [/^#\/track(?:\/([\w-]+))?$/, renderTrack, 'track'],
  [/^#\/learn$/, renderLearn, 'learn'],
  [/^#\/learn\/(\w+)$/, renderModule, 'learn'],
  [/^#\/quiz\/(\w+)$/, renderQuiz, 'learn'],
  [/^#\/progress$/, renderProgress, 'learn'],
  [/^#\/admin$/, renderAdmin, 'admin'],
  [/^#\/admin\/defence$/, renderDefence, 'admin'],
  [/^#\/admin\/([\w-]+)$/, renderAdminReport, 'admin']
];

function setView(html) {
  const v = view();
  v.innerHTML = html;
  v.classList.remove('enter');
  void v.offsetWidth;            // restart the entrance animation
  v.classList.add('enter');
}

async function router() {
  const hash = location.hash || '#/';
  for (const [re, fn, nav] of routes) {
    const m = hash.match(re);
    if (!m) continue;
    $$('#nav a, #tabbar a').forEach(a => {
      const on = a.dataset.route === nav;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#toasts').innerHTML = ''; $('#tip').hidden = true;
    document.body.classList.toggle('doom', fn === renderDefence);
    if (window.__doomTimer) { clearInterval(window.__doomTimer); window.__doomTimer = null; }
    const intro = document.getElementById('doomIntro'); if (intro && fn !== renderDefence) intro.remove();
    view().innerHTML = `<div class="loading" role="status">${t('loading')}</div>`;
    try { await fn(...m.slice(1)); }
    catch (e) {
      console.error(e);
      setView(`<div class="wrap page"><div class="note error" role="alert">${icon('alert')}<p><b>${t('error_generic')}</b><br>${esc(e.message)}</p></div></div>`);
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
function paintShellOnce() {
  $$('[data-mark]').forEach(el => { el.outerHTML = brandMark(34); });
  $$('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon); });
  $$('[data-guilloche]').forEach(el => { el.innerHTML = guilloche({ opacity: .16 }); });
}

function applyShellText() {
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  const lb = $('#langBtn');
  $('.lang-label', lb).textContent = t('lang_toggle');
  $('.lang-label', lb).setAttribute('lang', LANG === 'en' ? 'hi' : 'en');
  lb.setAttribute('aria-label', t('lang_switch_aria'));
  document.title = t('doc_title');
  const banner = $('#dbBanner');
  let cls = 'local', msg = t('db_local');
  if (DB.mode === 'firebase') { cls = 'cloud'; msg = t('db_cloud'); }
  else if (DB.failed) { cls = 'warn'; msg = t('db_failed'); }
  banner.className = 'banner ' + cls;
  banner.innerHTML = `<span class="dot" aria-hidden="true"></span><span>${esc(msg)}</span>`;
}

/* ---------- shared pieces ---------- */
function scaleHtml(score, labels = true) {
  const pos = Math.max(1, Math.min(99, score));
  return `<div class="scale" style="--pos:${pos}%" role="img" aria-label="${esc(t('risk_score'))}: ${score}/100">
    <div class="scale-track"><span></span><span></span><span></span></div>
    <i class="scale-pin"></i>
    ${labels ? `<div class="scale-labels" aria-hidden="true"><span>${t('risk_low')}</span><span>${t('risk_medium')}</span><span>${t('risk_high')}</span></div>` : ''}
  </div>`;
}

/* =========================================================
   HOME
   ========================================================= */
let specimenIdx = 0;

function specimenHtml() {
  const s = SAMPLES[specimenIdx % SAMPLES.length];
  const res = Checker.analyze(s.text, 'auto', LANG);   // the real rule engine, not a mock
  const top = res.findings.slice(0, 3);
  const body = (res.highlightHtml || '').replace(/ tabindex="0"/g, '').replace(/ title="[^"]*"/g, '') || (res.findings.length ? `<mark class="hl">${esc(res.text)}</mark>` : esc(res.text));
  return `
    <div class="specimen-head">
      <span class="live-dot">${t('spec_live')}</span>
      <span>${t('spec_example')}: <b>${esc(L(s.label))}</b></span>
    </div>
    <div class="specimen-msg hl-reveal" lang="${/[ऀ-ॿ]/.test(s.text) ? 'hi' : 'en'}">${body}</div>
    ${top.length ? `<ul class="specimen-notes">${top.map(f => `
      <li><i class="pin" aria-hidden="true"></i><span>${esc(L(f.title))}</span><span class="pts">+${f.weight}</span></li>`).join('')}
    </ul>` : `<ul class="specimen-notes"><li><i class="pin" style="background:var(--safe)" aria-hidden="true"></i><span>${t('risk_none')}</span><span class="pts">0</span></li></ul>`}
    <div class="specimen-foot lvl-${res.level}">
      <span class="verdict-text" style="color:var(--lvl)">${t('risk_' + res.level)} <span class="muted" style="font-weight:500">${res.score}/100</span></span>
      ${scaleHtml(res.score, false)}
      <button type="button" class="btn sm ghost" id="specNext">${icon('refresh')}${t('spec_next')}</button>
    </div>`;
}

function bindSpecimen() {
  $('#specNext').addEventListener('click', () => {
    specimenIdx++;
    $('#specimen').innerHTML = specimenHtml();
    bindSpecimen();
    $('#specNext').focus();
  });
}

async function renderHome() {
  let stats = { checks: 0, reports: 0, attempts: 0 };
  try { stats = await DB.getStats(); } catch (e) { console.warn(e); }
  const n = v => `<span class="n">${Number(v).toLocaleString(locale())}</span>`;

  setView(`
  <section class="hero on-dark">
    <div class="hero-art">${guilloche({ opacity: .22 })}</div>
    <div class="hero-art-2">${guilloche({ rings: 10, lobes: 14, opacity: .16 })}</div>
    <div class="wrap hero-inner">
      <div>
        <h1>${t('home_title')}</h1>
        <p class="hero-sub">${t('home_sub')}</p>
        <div class="actions">
          <a class="btn marigold lg" href="#/check">${icon('scan')}${t('home_cta_check')}</a>
          <a class="btn on-dark-ghost lg" href="#/learn">${t('home_cta_learn')}</a>
        </div>
        <p class="hero-privacy">${icon('lock')}<span>${t('home_privacy')}</span></p>
      </div>
      <div class="specimen" id="specimen" aria-live="polite">${specimenHtml()}</div>
    </div>
  </section>

  <section class="ledger">
    <div class="wrap">
      <p class="ledger-text">${tp('ledger_checks', stats.checks, { n: n(stats.checks) })} ${tp('ledger_reports', stats.reports, { n: n(stats.reports) })} ${tp('ledger_quizzes', stats.attempts, { n: n(stats.attempts) })}</p>
      <p class="ledger-foot">${t('ledger_foot', { rules: Checker.RULE_COUNT })}</p>
    </div>
  </section>

  <section class="flow" aria-labelledby="flowTitle">
    <div class="wrap">
      <div class="flow-head"><h2 class="section-title" id="flowTitle">${t('flow_title')}</h2></div>
      <ol class="flow-list">
        <li><a class="flow-row" href="#/check">
          <span class="flow-num">1</span>
          <span class="flow-verb">${t('flow_check')}${icon('arrowRight')}</span>
          <p class="flow-desc"><b>${t('feat_check_title')}</b>${t('feat_check_desc')}</p>
          <span class="flow-art" aria-hidden="true"><span class="mini-scale" style="display:block">${scaleHtml(72)}</span></span>
        </a></li>
        <li><a class="flow-row" href="#/report">
          <span class="flow-num">2</span>
          <span class="flow-verb">${t('flow_report')}${icon('arrowRight')}</span>
          <p class="flow-desc"><b>${t('feat_report_title')}</b>${t('feat_report_desc')}</p>
          <span class="flow-art" aria-hidden="true"><span class="mini-token" style="display:block"><small>${t('tracking_id')}</small>CK-7Q2M4A</span></span>
        </a></li>
        <li><a class="flow-row" href="#/track">
          <span class="flow-num">3</span>
          <span class="flow-verb">${t('flow_track')}${icon('arrowRight')}</span>
          <p class="flow-desc"><b>${t('track_title')}</b>${t('flow_track_desc')}</p>
          <span class="flow-art" aria-hidden="true"><span class="mini-journey"><i></i><s></s><i></i><s></s><i class="now"></i><s class="next"></s><i class="next"></i></span></span>
        </a></li>
      </ol>
    </div>
  </section>

  <section class="learn-band" aria-labelledby="learnTitle">
    <div class="wrap learn-band-inner">
      <div>
        <h2 id="learnTitle">${t('learn_band_title')}</h2>
        <p class="lede">${t('learn_band_text')}</p>
        <a class="btn primary lg" href="#/learn">${icon('learn')}${t('home_cta_learn')}</a>
      </div>
      <ul class="lesson-index">
        ${MODULES.map(m => `
          <li><a href="#/learn/${m.id}">
            <span class="li-icon">${scamIcon(m.id)}</span>
            <span><b>${esc(L(m.title))}</b><span class="li-sum">${esc(L(m.summary))}</span></span>
            ${icon('arrowRight', 'go')}
          </a></li>`).join('')}
      </ul>
    </div>
  </section>

  <section class="helpline on-dark" aria-labelledby="hlTitle">
    <div class="wrap helpline-inner">
      <a class="helpline-num" href="tel:1930" aria-label="${esc(t('call_1930'))}">1930</a>
      <div>
        <h2 id="hlTitle">${t('helpline_title')}</h2>
        <p>${t('helpline_text')}</p>
        <div class="actions">
          <a class="btn light lg" href="tel:1930">${icon('phone')}${t('call_1930')}</a>
          <a class="btn on-dark-ghost lg" href="https://cybercrime.gov.in" target="_blank" rel="noopener">${t('open_portal')}${icon('external')}</a>
        </div>
      </div>
    </div>
  </section>`);
  bindSpecimen();
}

/* =========================================================
   FEATURE 1 — SUSPICIOUS CONTENT CHECKER
   ========================================================= */
let checkType = 'auto';

function renderCheck() {
  const types = ['auto', 'link', 'message', 'email'];
  const watch = [['otp', 'watch_otp'], ['link', 'watch_links'], ['alert', 'watch_threat'], ['qr', 'watch_money'], ['otp', 'watch_remote'], ['arrest', 'watch_arrest'], ['calendar', 'watch_live']];

  setView(`
  <div class="wrap page">
    <header class="page-head">
      <h1>${t('check_title')}</h1>
      <p>${t('check_sub')}</p>
    </header>

    <div class="check-layout">
      <div class="slip check-slip" id="checkSlip">
        <fieldset class="seg">
          <legend>${t('check_type_label')}</legend>
          ${types.map(ty => `
            <label class="seg-opt">
              <input type="radio" name="ctype" value="${ty}" ${ty === checkType ? 'checked' : ''}>
              <span>${t('type_' + ty)}</span>
            </label>`).join('')}
        </fieldset>

        <div class="check-field">
          <label for="chkInput">${t('check_input_label')}</label>
          <textarea id="chkInput" rows="7" placeholder="${esc(t('check_placeholder'))}" aria-describedby="chkErr" spellcheck="false">${esc(lastCheck ? lastCheck.text : '')}</textarea>
          <span class="scanline" aria-hidden="true"></span>
          <p class="field-error" id="chkErr" hidden>${icon('alert')}<span>${t('empty_input')}</span></p>
        </div>

        <div class="samples">
          <span class="samples-label" id="samplesLbl">${t('samples_label')}</span>
          <div class="chips" role="group" aria-labelledby="samplesLbl">
            ${SAMPLES.map((s, i) => `<button type="button" class="chip" data-sample="${i}">${esc(L(s.label))}</button>`).join('')}
          </div>
        </div>

        <div class="check-actions">
          <div class="actions">
            <button class="btn primary lg" id="chkBtn" type="button">${icon('scan')}<span>${t('check_btn')}</span></button>
            <button class="btn quiet" id="chkClear" type="button">${t('check_clear')}</button>
          </div>
          <span class="kbd-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> ${t('check_kbd')}</span>
        </div>
      </div>

      <aside class="check-aside" aria-labelledby="watchTitle">
        <div>
          <h2 id="watchTitle">${t('watch_title')}</h2>
          <ul class="watch-list">${watch.map(([ic, k]) => `<li>${icon(ic)}<span>${t(k)}</span></li>`).join('')}</ul>
        </div>
        <div class="note info">${icon('lock')}<p>${t('check_privacy')}</p></div>
      </aside>
    </div>

    <div id="chkResult" class="result" aria-live="polite"></div>
  </div>`);

  const input = $('#chkInput');
  $$('input[name="ctype"]').forEach(r => r.addEventListener('change', e => { checkType = e.target.value; }));
  $$('[data-sample]').forEach(b => b.addEventListener('click', () => {
    input.value = SAMPLES[+b.dataset.sample].text;
    clearInputError();
    runCheck();
  }));
  $('#chkClear').addEventListener('click', () => { input.value = ''; $('#chkResult').innerHTML = ''; lastCheck = null; clearInputError(); input.focus(); });
  $('#chkBtn').addEventListener('click', runCheck);
  input.addEventListener('input', clearInputError);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runCheck(); });

  if (lastCheck) {
    const base = Checker.analyze(lastCheck.text, checkType, LANG);
    showResult(base, false);
    startLive(base, Intel.check(base.urls));   // answers instantly from cache
  }
}

function clearInputError() {
  const input = $('#chkInput');
  if (!input) return;
  input.removeAttribute('aria-invalid');
  $('#chkErr').hidden = true;
}

let scanning = false;
function runCheck() {
  if (scanning) return;
  const input = $('#chkInput');
  const text = input.value;
  if (!text.trim()) {
    input.setAttribute('aria-invalid', 'true');
    $('#chkErr').hidden = false;
    input.focus();
    return;
  }
  const res = Checker.analyze(text, checkType, LANG);
  lastCheck = res;
  DB.incrementChecks();
  const livePromise = Intel.check(res.urls);   // only the links are sent, never the text

  // A short, visible pass over the text so people see that something was read.
  // The analysis itself is already complete — this delay is presentation only.
  const delay = reducedMotion() ? 0 : 750;
  const slip = $('#checkSlip'), btn = $('#chkBtn');
  scanning = true;
  slip.classList.add('is-scanning');
  btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
  $('span', btn).textContent = t('checking');
  $('#chkResult').innerHTML = `<p class="sr-only">${t('checking')}</p>`;
  setTimeout(() => {
    scanning = false;
    if (!document.body.contains(slip)) return;
    slip.classList.remove('is-scanning');
    btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy');
    $('span', btn).textContent = t('check_btn');
    showResult(res, true);
    $('#chkResult').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    startLive(res, livePromise);
  }, delay);
}

// Waits for the live link checks, then re-draws the result with them merged in.
async function startLive(base, promise) {
  let live = null;
  try { live = await promise; } catch (e) { console.warn(e); }
  if (!live) return;
  // ignore if the person has since checked something else or left the page
  if (!lastCheck || lastCheck.text !== base.text || !$('#chkResult')) return;
  const merged = Intel.merge(base, live);
  merged.prevScore = base.score;
  lastCheck = merged;
  showResult(merged, merged.score !== base.score);
}

function liveHtml(res) {
  const okUrls = res.urls.filter(u => u.ok).slice(0, 5);
  if (!okUrls.length) return '';
  const live = res.live;
  const sub = (!live && Intel.sbEnabled) || (live && live.sbEnabled) ? t('live_sub') : t('live_sub_nosb');
  const fact = (cls, ic, text) => `<li class="lf lf-${cls}">${icon(ic)}<span>${text}</span></li>`;
  const ageText = (a) => {
    const date = fmtDate(a.created);
    if (a.days < 1) return t('live_age_today');
    if (a.days < 90) return tp('live_age_days', a.days, { date });
    if (a.days < 365) return tp('live_age_months', Math.floor(a.days / 30.44), { date });
    return tp('live_age_years', Math.floor(a.days / 365.25), { date });
  };
  const rows = !live
    ? okUrls.map(u => `<div class="live-row is-loading"><div class="live-domain">${esc(u.domain)}</div><ul class="live-facts"><li class="lf lf-muted"><span class="live-spin" aria-hidden="true"></span><span>${t('live_loading')}</span></li></ul></div>`).join('')
    : live.rows.map(r => {
        const facts = [];
        if (r.sb.status === 'listed') facts.push(fact('bad', 'alert', t('live_sb_listed', { types: r.sb.types.map(x => t('threat_' + x) === 'threat_' + x ? t('threat_other') : t('threat_' + x)).join(', ') })));
        else if (r.sb.status === 'not_listed') facts.push(fact('neutral', 'search', t('live_sb_clear')));
        else if (r.sb.status === 'error') facts.push(fact('muted', 'info', t('live_sb_error')));
        const a = r.age;
        if (a.status === 'ok') facts.push(fact(a.days < 30 && !r.isShort ? 'bad' : a.days < 90 && !r.isShort ? 'warn' : 'neutral', 'calendar', ageText(a) + (r.isShort ? ` <span class="muted">${t('live_age_short')}</span>` : '')));
        else if (a.status === 'unknown') facts.push(fact('muted', 'calendar', t('live_age_unknown')));
        else if (a.status === 'skip') facts.push(fact('muted', 'calendar', t('live_age_ip')));
        else facts.push(fact('muted', 'calendar', t('live_age_error')));
        return `<div class="live-row"><div class="live-domain">${esc(r.domain)}</div><ul class="live-facts">${facts.join('')}</ul></div>`;
      }).join('');
  const up = live && res.prevScore != null && res.score > res.prevScore
    ? `<p class="live-up">${icon('alert')}<span>${t('live_score_up', { from: res.prevScore, to: res.score })}</span></p>` : '';
  return `
    <section class="live" aria-labelledby="liveTitle" aria-busy="${live ? 'false' : 'true'}">
      <h3 class="panel-title" id="liveTitle">${t('live_title')} <small>${sub}</small></h3>
      <div class="live-box">${rows}</div>
      ${up}
      ${live && live.sbEnabled ? `<p class="live-note">${t('live_note')}</p>` : ''}
    </section>`;
}

function stampSvg(score, level) {
  return `<svg viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="80" r="74" fill="none" stroke="currentColor" stroke-width="4"/>
    <circle cx="80" cy="80" r="64" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 4"/>
    <circle cx="80" cy="80" r="56" fill="var(--lvl-soft)" opacity=".6"/>
    <text x="80" y="88" text-anchor="middle" class="stamp-score">${score}</text>
    <text x="80" y="110" text-anchor="middle" class="stamp-of">/ 100</text>
  </svg>`;
}

function urlLineHtml(u) {
  if (!u.ok) return `<div class="url-line">${esc(u.url)}</div>`;
  const lower = u.url.toLowerCase();
  const afterScheme = lower.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  const offset = lower.length - afterScheme.length;
  const slash = afterScheme.search(/[/?#]/);
  const authEnd = offset + (slash === -1 ? afterScheme.length : slash);
  const idx = lower.lastIndexOf(u.domain, authEnd - u.domain.length);
  if (idx < 0) return `<div class="url-line">${esc(u.url)}</div>`;
  return `<div class="url-line">${esc(u.url.slice(0, idx))}<span class="url-domain">${esc(u.url.slice(idx, idx + u.domain.length))}</span>${esc(u.url.slice(idx + u.domain.length))}</div>`;
}

function findingEvidence(f) {
  if (!f.detail) return '';
  const isTextRule = !/^(url_|link$|email_|live_)/.test(f.id);
  if (isTextRule) return `<div class="evidence">${f.detail.split(' · ').map(d => `<span class="hlmark">${esc(d)}</span>`).join(' ')}</div>`;
  return `<div class="evidence"><code>${esc(f.detail)}</code></div>`;
}

function showResult(res, animate) {
  if (!res) return;
  const box = $('#chkResult');
  const levelText = t('risk_' + res.level);
  const wClass = w => (w >= 25 ? 'w-high' : w >= 15 ? 'w-mid' : 'w-low');

  const findings = res.findings.length ? `
    <div>
      <h3 class="panel-title">${t('findings_title')} <small>${tp('findings_count', res.findings.length)}</small></h3>
      <ol class="findings">
        ${res.findings.map(f => `
          <li class="finding">
            <span class="finding-pts ${wClass(f.weight)}"><span aria-hidden="true">+${f.weight}</span><span class="sr-only">${t('points', { n: f.weight })}</span></span>
            <div>
              <b>${esc(L(f.title))}</b>
              <p>${esc(L(f.explain))}</p>
              ${findingEvidence(f)}
            </div>
          </li>`).join('')}
      </ol>
    </div>` : '';

  const marked = res.highlightHtml && res.findings.length ? `
    <div class="sticky-col">
      <h3 class="panel-title">${t('highlighted_title')}</h3>
      <div class="marked ${animate ? 'hl-reveal' : ''}">${res.highlightHtml}</div>
      <p class="muted small" style="margin-top:10px">${t('hl_hint')}</p>
    </div>` : '';

  const links = res.urls.length ? `
    <div class="url-anatomy">
      <h3 class="panel-title">${t('link_analysis')}</h3>
      ${res.urls.map(u => `
        <div class="url-card">
          ${urlLineHtml(u)}
          ${u.ok ? `<div class="url-owner">${t('real_owner')}: <b>${esc(u.domain)}</b></div>` : `<div class="url-owner">${t('couldnt_parse')}</div>`}
        </div>`).join('')}
    </div>` : '';

  const showReport = res.score >= 30 && res.topModule;
  const mod = res.topModule ? moduleById(res.topModule) : null;
  const next = [];
  if (res.level === 'high') next.push(`<a class="next-card urgent" href="tel:1930">${icon('phone')}<span><b>${t('next_lost_money')}</b><span>${t('next_lost_money_sub')}</span></span>${icon('arrowRight', 'go')}</a>`);
  if (showReport) next.push(`<a class="next-card" href="#/report" id="reportThis">${icon('report')}<span><b>${t('btn_report_this')}</b><span>${t('next_report_sub')}</span></span>${icon('arrowRight', 'go')}</a>`);
  if (mod) next.push(`<a class="next-card" href="#/learn/${mod.id}">${scamIcon(mod.id)}<span><b>${t('btn_learn_this')}</b><span>${esc(L(mod.title))}</span></span>${icon('arrowRight', 'go')}</a>`);

  let body;
  if (!res.findings.length) {
    body = `<div class="result-grid"><div class="none-box" style="grid-column:1/-1">${icon('info')}<p>${t('result_none_text')}</p></div></div>${links}`;
  } else if (res.mode === 'link') {
    body = `<div class="result-grid">${links.replace('url-anatomy', 'url-anatomy" style="margin-top:0')}${findings}</div>`;
  } else {
    body = `<div class="result-grid">${marked || ''}${findings}</div>${links}`;
  }

  box.innerHTML = `
    <section class="lvl-${res.level} ${animate ? 'stamp-in' : ''}" aria-labelledby="verdictTitle">
      <div class="verdict">
        <div class="stamp">${stampSvg(res.score, res.level)}</div>
        <div>
          <h2 id="verdictTitle">${levelText}</h2>
          <p>${t('verdict_' + res.level)} <span class="sr-only">${t('risk_score')}: ${res.score}/100.</span></p>
          ${scaleHtml(res.score)}
        </div>
      </div>
      ${body}
      ${liveHtml(res)}
      ${next.length ? `<h3 class="panel-title" style="margin-top:32px">${t('next_steps')}</h3><div class="next" style="margin-top:0">${next.join('')}</div>` : ''}
      ${res.score > 0 ? `
      <div class="dispute">
        <span class="dispute-ic">${icon('userCheck')}</span>
        <div><b>${t('dispute_title')}</b><p>${t('dispute_text')}</p></div>
        <a class="btn ghost" href="#/review">${t('dispute_btn')}</a>
      </div>` : ''}
      <p class="disclaimer">${icon('info')}<span>${t('result_disclaimer')}</span></p>
    </section>`;
  $$('mark.hl[title]', box).forEach(m => m.removeAttribute('title'));
}


/* =========================================================
   PHASE 2 — FALSE POSITIVES & MANUAL REVIEW
   The automated (rule-based) result is frozen when a report is
   filed. A reviewer's decision is stored separately next to it,
   so the two can always be compared — nothing is overwritten.
   ========================================================= */
const verdictBadge = (v, cls = '') => `<span class="vbadge v-${esc(v)} ${cls}">${icon(v === 'legitimate' ? 'check' : v === 'suspicious' ? 'alert' : 'info')}<span>${t('verdict_' + v)}</span></span>`;
const pendingBadge = (cls = '') => `<span class="vbadge v-pending ${cls}">${icon('userCheck')}<span>${t('verdict_pending')}</span></span>`;
const levelChip = a => `<span class="achip lvl-${esc(a.level)}"><i aria-hidden="true"></i><b>${t('risk_' + a.level)}</b><span>${esc(a.score)}/100</span></span>`;

// Which defence panel a case belongs to. Only a manual "legitimate" clears a case.
const defenceSide = r => (r.review && r.review.verdict === 'legitimate' ? 'jarvis' : 'ultron');
const ultronGroup = r => (!r.review ? 'awaiting' : r.review.verdict === 'inconclusive' ? 'inconclusive' : 'suspicious');
const isOpenCase = r => !['resolved', 'closed', 'cleared'].includes(r.status);
const autoFlagged = a => a && a.score >= 30;

// How the automated result and the manual review relate
function comparison(r) {
  const a = r.automated, v = r.review && r.review.verdict;
  if (!a || !v) return null;
  if (v === 'inconclusive') return 'inconclusive';
  if (v === 'legitimate') return autoFlagged(a) ? 'false_positive' : 'agree_clean';
  return autoFlagged(a) ? 'confirmed' : 'missed';
}

function autoBox(r) {
  const a = r.automated;
  return `
  <section class="rbox rbox-auto">
    <header class="rbox-head"><span class="rbox-ic">${icon('cpu')}</span><div><h3>${t('auto_title')}</h3>
      <p>${a ? t('auto_meta', { n: a.ruleCount || Checker.RULE_COUNT, date: fmtDateTime(a.checkedAt) }) : t('auto_none_meta')}</p></div></header>
    ${a ? `
      <div class="rbox-verdict">${levelChip(a)}</div>
      ${a.findings && a.findings.length
        ? `<ul class="rbox-list">${a.findings.slice(0, 5).map(f => `<li><span class="w">+${esc(f.weight)}</span><span>${esc(L(f.title))}</span></li>`).join('')}</ul>`
        : `<p class="muted small">${t('risk_none')}</p>`}
      <p class="rbox-lock">${icon('lock')}<span>${t('auto_locked')}</span></p>`
    : `<p class="muted small">${t('auto_none')}</p>`}
  </section>`;
}

function manualBox(r) {
  const rv = r.review, rq = r.reviewRequest;
  let body;
  if (rv) {
    body = `<div class="rbox-verdict">${verdictBadge(rv.verdict)}</div>
      <blockquote class="rbox-reason">${esc(rv.reason)}</blockquote>
      <p class="rbox-meta">${t('reviewed_on', { date: fmtDateTime(rv.at) })}</p>
      ${rq ? `<details class="rbox-req"><summary>${t('citizen_request')}</summary><blockquote class="rbox-reason">${esc(rq.reason)}</blockquote></details>` : ''}`;
  } else if (rq) {
    body = `<div class="rbox-verdict">${pendingBadge()}</div>
      <p class="rbox-meta">${t('review_requested_on', { date: fmtDateTime(rq.at) })}</p>
      <blockquote class="rbox-reason">${esc(rq.reason)}</blockquote>`;
  } else {
    body = `<div class="rbox-verdict"><span class="vbadge v-none"><span>${t('review_none')}</span></span></div><p class="muted small">${t('manual_none')}</p>`;
  }
  return `
  <section class="rbox rbox-manual">
    <header class="rbox-head"><span class="rbox-ic">${icon('userCheck')}</span><div><h3>${t('manual_title')}</h3><p>${t('manual_meta')}</p></div></header>
    ${body}
  </section>`;
}

function reviewPair(r) {
  const c = comparison(r);
  return `
  <div class="rpair">${autoBox(r)}${manualBox(r)}</div>
  ${c ? `<p class="rcompare rc-${c}">${icon(c === 'false_positive' || c === 'missed' ? 'alert' : c === 'inconclusive' ? 'info' : 'check')}<span>${t('cmp_' + c)}</span></p>` : ''}`;
}

// Remember a panel move for a few minutes so the Defence view can highlight it
function markMoved(id, side) { try { sessionStorage.setItem('ck_moved', JSON.stringify({ id, side, at: Date.now() })); } catch (e) { /* storage off */ } }
function recentMove() {
  try { const m = JSON.parse(sessionStorage.getItem('ck_moved')); return m && Date.now() - m.at < 10 * 60 * 1000 ? m : null; } catch (e) { return null; }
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

  setView(`
  <div class="wrap page">
    <header class="page-head">
      <h1>${t('report_title')}</h1>
      <p>${t('report_sub')}</p>
    </header>

    <div class="report-layout">
      <form id="reportForm" novalidate>
        ${pre ? `<div class="note info" style="margin-bottom:18px">${icon('info')}<p>${t('prefilled_note')}</p></div>` : ''}
        <div id="rError" class="note error" role="alert" hidden style="margin-bottom:18px"></div>

        <section class="slip form-step">
          <div class="step-head"><span class="step-num">1</span><div><h2>${t('step1_title')}</h2><p>${t('step1_sub')}</p></div></div>
          <fieldset class="cat-grid" id="rCatSet" aria-describedby="rCatErr">
            <legend class="sr-only">${t('f_category')} (${t('f_required')})</legend>
            ${CATEGORIES.map(c => `
              <label class="cat-opt">
                <input type="radio" name="rCat" value="${c}" ${c === preCat ? 'checked' : ''}>
                <span>${scamIcon(c)}${t('cat_' + c)}</span>
              </label>`).join('')}
          </fieldset>
          <p class="field-error" id="rCatErr" hidden>${icon('alert')}<span>${t('err_category')}</span></p>
        </section>

        <section class="slip form-step">
          <div class="step-head"><span class="step-num">2</span><div><h2>${t('step2_title')}</h2><p>${t('step2_sub')}</p></div></div>
          <div class="field">
            <label for="rDesc">${t('f_desc')}<span class="req" aria-hidden="true">*</span></label>
            <textarea id="rDesc" rows="7" required aria-describedby="rDescCount rDescErr" placeholder="${esc(t('f_desc_ph'))}">${esc(preDesc)}</textarea>
            <div class="counter" id="rDescCount"><span>${t('desc_min')}</span><span class="count" id="rDescN"></span></div>
            <p class="field-error" id="rDescErr" hidden>${icon('alert')}<span>${t('err_desc')}</span></p>
          </div>
          <div class="row-2">
            <div class="field">
              <label for="rDate">${t('f_date')}</label>
              <input type="date" id="rDate" max="${today}" value="${today}">
            </div>
            <div class="field">
              <label for="rAmount">${t('f_amount')}<span class="opt">${t('f_optional')}</span></label>
              <div class="input-wrap has-prefix"><span class="prefix" aria-hidden="true">₹</span><input type="number" id="rAmount" min="0" step="1" inputmode="numeric" placeholder="0"></div>
            </div>
          </div>
        </section>

        <section class="slip form-step">
          <div class="step-head"><span class="step-num">3</span><div><h2>${t('step3_title')}</h2><p>${t('step3_sub')}</p></div></div>
          <div class="field">
            <span class="field-label" id="rFileLbl">${t('f_evidence')}<span class="opt">${t('f_optional')}</span></span>
            <label class="dropzone" id="rDrop">
              <span class="dz-icon">${icon('image')}</span>
              <span><b>${t('dz_title')}</b><small>${t('f_evidence_hint')}</small></span>
              <input type="file" id="rFile" accept="image/*" aria-labelledby="rFileLbl">
            </label>
            <div class="preview-wrap" id="rPrevWrap" hidden>
              <img id="rPreview" class="preview" alt="">
              <div><span class="small" id="rFileName"></span><br><button type="button" class="linkbtn small" id="rRemove">${t('dz_remove')}</button></div>
            </div>
          </div>
          <div class="row-2">
            <div class="field">
              <label for="rName">${t('f_name')}<span class="opt">${t('f_optional')}</span></label>
              <input type="text" id="rName" autocomplete="name" maxlength="80">
            </div>
            <div class="field">
              <label for="rContact">${t('f_contact')}<span class="opt">${t('f_optional')}</span></label>
              <input type="text" id="rContact" autocomplete="email" maxlength="80">
            </div>
          </div>
          <p class="hint" style="margin-top:-6px">${t('contact_hint')}</p>
        </section>

        <div class="form-submit">
          <button type="submit" class="btn primary lg" id="rSubmit">${t('f_submit')}</button>
          <p>${t('submit_note')}</p>
        </div>
      </form>

      <aside class="report-aside">
        <div class="aside-1930">
          <a class="num" href="tel:1930" aria-label="${esc(t('call_1930'))}">1930</a>
          <p>${t('aside_1930')}</p>
        </div>
        <div class="slip aside-card">
          <h2>${t('after_title')}</h2>
          <ol class="aside-steps"><li>${t('after_1')}</li><li>${t('after_2')}</li><li>${t('after_3')}</li></ol>
        </div>
      </aside>
    </div>
  </div>`);

  const desc = $('#rDesc');
  const updateCount = () => {
    const n = desc.value.trim().length;
    const el = $('#rDescN');
    el.textContent = n >= 20 ? t('desc_ok') : t('desc_count', { n, min: 20 });
    el.classList.toggle('ok', n >= 20);
    if (n >= 20) { desc.removeAttribute('aria-invalid'); $('#rDescErr').hidden = true; }
  };
  desc.addEventListener('input', updateCount);
  updateCount();
  $$('input[name="rCat"]').forEach(r => r.addEventListener('change', () => { $('#rCatSet').classList.remove('invalid'); $('#rCatErr').hidden = true; }));

  let evidence = null, evidenceName = '';
  const clearFile = () => {
    evidence = null; evidenceName = '';
    $('#rFile').value = ''; $('#rPrevWrap').hidden = true;
  };
  $('#rFile').addEventListener('change', async e => {
    const file = e.target.files[0];
    evidence = null; $('#rPrevWrap').hidden = true;
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast(t('err_image'), 'warn'); e.target.value = ''; return; }
    try {
      evidence = await compressImage(file);
      evidenceName = file.name;
      $('#rPreview').src = evidence;
      $('#rFileName').textContent = file.name;
      $('#rPrevWrap').hidden = false;
    } catch (err) { toast(t('err_image'), 'warn'); }
  });
  $('#rRemove').addEventListener('click', () => { clearFile(); $('#rFile').focus(); });
  const drop = $('#rDrop');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, () => drop.classList.add('drag')));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('drag')));

  $('#reportForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#rError'); err.hidden = true;
    const category = ($('input[name="rCat"]:checked') || {}).value || '';
    const description = desc.value.trim();
    const problems = [];
    if (!category) {
      $('#rCatSet').classList.add('invalid'); $('#rCatErr').hidden = false;
      problems.push(['err_category', () => $('input[name="rCat"]').focus()]);
    }
    if (description.length < 20) {
      desc.setAttribute('aria-invalid', 'true'); $('#rDescErr').hidden = false;
      problems.push(['err_desc', () => desc.focus()]);
    }
    if (problems.length) {
      err.innerHTML = `${icon('alert')}<p><b>${t('err_summary')}</b><br>${problems.map(p => t(p[0])).join('<br>')}</p>`;
      err.hidden = false;
      problems[0][1]();
      return;
    }

    const btn = $('#rSubmit');
    btn.disabled = true; btn.classList.add('is-busy'); btn.textContent = t('submitting');
    try {
      const id = await DB.addReport({
        category, description,
        incidentDate: $('#rDate').value,
        amount: Math.max(0, Number($('#rAmount').value) || 0),
        name: $('#rName').value.trim(),
        contact: $('#rContact').value.trim(),
        evidence, evidenceName,
        source: pre ? 'checker' : 'direct',
        riskScore: pre ? pre.score : null,
        kind: 'fraud',
        automated: pre ? DB.snapshotOf(pre) : null,   // frozen copy of the automated result
        reviewRequest: null
      });
      lastCheck = null;
      showReportSuccess(id);
    } catch (ex) {
      console.error(ex);
      err.innerHTML = `${icon('alert')}<p><b>${t('error_generic')}</b><br>${esc(ex.message)}</p>`;
      err.hidden = false; err.scrollIntoView({ block: 'center' });
      btn.disabled = false; btn.classList.remove('is-busy'); btn.textContent = t('f_submit');
    }
  });
}

function showReportSuccess(id, kind = 'fraud') {
  const isReview = kind === 'review';
  setView(`
  <div class="wrap page">
    <div class="receipt-wrap">
      <div class="done-mark">${icon(isReview ? 'userCheck' : 'check')}</div>
      <h1>${t(isReview ? 'rr_success_title' : 'report_success_title')}</h1>
      <p>${t(isReview ? 'rr_success_text' : 'report_success_text')}</p>

      <div class="receipt">
        <div class="receipt-art">${guilloche({ opacity: .14 })}</div>
        <div class="receipt-top">
          <small>${t('tracking_id')}</small>
          <div class="tracking-id" id="trackId">${esc(id)}</div>
          <p class="muted small" style="margin:10px 0 0">${t('filed_on', { date: fmtDateTime(new Date().toISOString()) })}</p>
        </div>
        <div class="receipt-perf" aria-hidden="true"></div>
        <div class="receipt-bottom">
          <button class="btn ghost" id="copyBtn" type="button">${icon('copy')}${t('btn_copy')}</button>
          <a class="btn primary" href="#/track/${esc(id)}">${icon('track')}${t('btn_track_it')}</a>
        </div>
      </div>

      <div class="receipt-foot">
        ${isReview ? `<a href="#/check" class="linkbtn">${t('rr_back')}</a>` : `
        <div class="note warn" style="text-align:left">${icon('phone')}<p>${t('urgent_note')} <a href="tel:1930"><b>1930</b></a></p></div>
        <a href="#/report" class="linkbtn" id="newReport">${t('btn_new_report')}</a>`}
      </div>
    </div>
  </div>`);
  $('#copyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(id); toast(t('copied')); }
    catch (e) {
      const r = document.createRange(); r.selectNodeContents($('#trackId'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      toast(t('copy_manual'), 'info');
    }
  });
  if (!isReview) $('#newReport').addEventListener('click', e => { e.preventDefault(); renderReport(); window.scrollTo(0, 0); });
}

/* ---------- Request a review of a checker result ---------- */
function renderReviewRequest() {
  const res = lastCheck;
  if (!res || !res.score) {
    setView(`<div class="wrap page"><a class="back" href="#/check">${icon('arrowLeft')}${t('rr_back')}</a>
      <div class="empty">${icon('info')}<p>${t('rr_none')}</p></div></div>`);
    return;
  }
  const snap = DB.snapshotOf(res);
  setView(`
  <div class="wrap page">
    <a class="back" href="#/check">${icon('arrowLeft')}${t('rr_back')}</a>
    <header class="page-head">
      <h1>${t('rr_title')}</h1>
      <p>${t('rr_sub')}</p>
    </header>
    <div class="rr-layout">
      <form class="slip" id="rrForm" novalidate>
        <h2 class="sub-title">${t('rr_message')}</h2>
        <div class="desc-box" style="margin-bottom:22px">${esc(res.text)}</div>
        <div class="field">
          <label for="rrReason">${t('rr_reason')}<span class="req" aria-hidden="true">*</span></label>
          <textarea id="rrReason" rows="5" maxlength="1000" required aria-describedby="rrHint rrErr" placeholder="${esc(t('rr_reason_ph'))}"></textarea>
          <span class="hint" id="rrHint">${t('rr_reason_hint')}</span>
          <p class="field-error" id="rrErr" hidden>${icon('alert')}<span>${t('err_rr_reason')}</span></p>
        </div>
        <div class="field">
          <label for="rrContact">${t('f_contact')}<span class="opt">${t('f_optional')}</span></label>
          <input type="text" id="rrContact" autocomplete="email" maxlength="80">
        </div>
        <div class="form-submit">
          <button type="submit" class="btn primary lg" id="rrSubmit">${icon('userCheck')}${t('rr_submit')}</button>
        </div>
      </form>
      <aside>
        ${autoBox({ automated: snap })}
      </aside>
    </div>
  </div>`);

  const reason = $('#rrReason');
  reason.addEventListener('input', () => { if (reason.value.trim().length >= 10) { reason.removeAttribute('aria-invalid'); $('#rrErr').hidden = true; } });
  $('#rrForm').addEventListener('submit', async e => {
    e.preventDefault();
    const why = reason.value.trim();
    if (why.length < 10) { reason.setAttribute('aria-invalid', 'true'); $('#rrErr').hidden = false; reason.focus(); return; }
    const btn = $('#rrSubmit'); btn.disabled = true; btn.classList.add('is-busy');
    try {
      const now = new Date().toISOString();
      const id = await DB.addReport({
        kind: 'review', source: 'checker',
        category: MODULE_TO_CATEGORY[res.topModule] || 'other',
        description: res.text.slice(0, 5000),
        incidentDate: now.slice(0, 10), amount: 0, name: '',
        contact: $('#rrContact').value.trim(),
        evidence: null, evidenceName: '',
        riskScore: res.score, automated: snap,
        reviewRequest: { reason: why, at: now }
      });
      showReportSuccess(id, 'review');
    } catch (ex) {
      console.error(ex);
      toast(t('error_generic'), 'warn'); btn.disabled = false; btn.classList.remove('is-busy');
    }
  });
}

/* =========================================================
   FEATURE 2 — TRACK STATUS (citizen view)
   ========================================================= */
function journeyHtml(report) {
  const closed = report.status === 'closed';
  const flow = report.status === 'cleared' ? ['submitted', 'under_review', 'cleared'] : FLOW;
  const current = closed ? flow.length : flow.indexOf(report.status);
  const notes = report.notes || [];
  const when = s => {
    if (s === 'submitted') return report.createdAt;
    const n = notes.find(x => x.status === s);
    return n ? n.at : null;
  };
  const items = flow.map((s, i) => {
    const done = i < current, cur = i === current;
    const final = cur && (s === 'resolved' || s === 'cleared');
    const w = (done || cur) ? when(s) : null;
    return `<li class="${done ? 'done' : cur ? 'current' : ''} ${final ? 'final' : ''}" ${cur ? 'aria-current="step"' : ''}>
      <span class="dot">${done || final ? icon('check') : i + 1}</span>
      <span class="lbl">${t('status_' + s)}</span>
      ${w ? `<span class="when">${fmtDate(w)}</span>` : ''}
    </li>`;
  });
  if (closed) items.push(`<li class="current closed" aria-current="step"><span class="dot">${icon('x')}</span><span class="lbl">${t('status_closed')}</span>${when('closed') ? `<span class="when">${fmtDate(when('closed'))}</span>` : ''}</li>`);
  return `<ol class="journey" style="--n:${items.length}">${items.join('')}</ol>`;
}

function notesHtml(report) {
  const notes = (report.notes || []).slice().reverse();
  if (!notes.length) return `<div class="empty">${icon('info')}<p>${t('no_notes')}</p></div>`;
  const entry = n => {
    if (n.event === 'review_requested') return `<span class="ev">${icon('userCheck')}${t('ev_review_requested')}</span>${n.text ? `<blockquote class="ev-quote">${esc(n.text)}</blockquote>` : ''}`;
    if (n.event === 'classified') return `<span class="ev-row">${verdictBadge(n.verdict, 'sm')}<span class="ev-label">${t('ev_classified')}</span>${statusBadge(n.status)}</span>${n.text ? `<p>${esc(n.text)}</p>` : ''}`;
    return `${statusBadge(n.status)}${n.text ? `<p>${esc(n.text)}</p>` : ''}`;
  };
  return `<ul class="log">${notes.map(n => `
    <li>
      <time datetime="${esc(n.at)}">${fmtDateTime(n.at)}</time>
      <div>${entry(n)}</div>
    </li>`).join('')}</ul>`;
}

function caseMeta(r, extended) {
  const rows = [
    [t('category'), t('cat_' + r.category)],
    extended ? [t('f_date'), fmtDate(r.incidentDate)] : null,
    [t('reported_on'), extended ? fmtDateTime(r.createdAt) : fmtDate(r.createdAt)],
    [t('last_update'), fmtDate(r.updatedAt)],
    (r.amount || extended) ? [t('amount'), r.amount ? money(r.amount) : '—'] : null
  ];
  if (extended) {
    rows.push([t('reporter'), r.name ? esc(r.name) : `<span class="muted">${t('anonymous')}</span>`]);
    rows.push([t('contact'), r.contact ? esc(r.contact) : `<span class="muted">${t('anonymous')}</span>`]);
    if (r.riskScore != null) rows.push([t('risk_score'), `${esc(r.riskScore)}/100`]);
  }
  return `<dl class="meta">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

async function renderTrack(id) {
  setView(`
  <div class="wrap page">
    <header class="page-head">
      <h1>${t('track_title')}</h1>
      <p>${t('track_sub')}</p>
    </header>
    <form class="slip track-form" id="trackForm" role="search">
      <label for="tId" class="sr-only">${t('tracking_id')}</label>
      <input id="tId" placeholder="${esc(t('track_ph'))}" value="${esc(id || '')}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20">
      <button class="btn primary lg" type="submit">${icon('search')}${t('track_btn')}</button>
    </form>
    <p class="track-hint">${t('track_hint')}</p>
    <div id="trackResult" aria-live="polite"></div>
  </div>`);

  $('#trackForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#tId').value.trim().toUpperCase();
    if (!v) { $('#tId').focus(); return; }
    if (location.hash === '#/track/' + v) router(); else location.hash = '#/track/' + v;
  });
  if (!id) return;

  const box = $('#trackResult');
  box.innerHTML = `<div class="loading" role="status">${t('loading')}</div>`;
  const r = await DB.getReport(id);
  if (!r) {
    box.innerHTML = `<div class="case"><div class="empty" role="alert">${icon('search')}<p><b>${t('track_not_found_title', { id: esc(String(id).toUpperCase()) })}</b>${t('track_not_found')}</p></div></div>`;
    return;
  }

  box.innerHTML = `
  <article class="case">
    <div class="case-head">
      <div><small>${t('tracking_id')}</small><div class="tracking-id sm">${esc(r.id)}</div></div>
      ${statusBadge(r.status, 'lg')}
    </div>
    ${caseMeta(r, false)}
    <h2 class="sub-title" style="margin-top:30px">${t('results_title')}</h2>
    ${reviewPair(r)}
    ${r.automated && !r.reviewRequest ? `
    <form class="slip rr-inline" id="rrForm" novalidate>
      <div><h3>${t('rr_inline_title')}</h3><p>${t('rr_inline_text')}</p></div>
      <div class="field" style="margin:0">
        <label for="rrReason">${t('rr_reason')}</label>
        <textarea id="rrReason" rows="3" maxlength="1000" aria-describedby="rrErr" placeholder="${esc(t('rr_reason_ph'))}"></textarea>
        <p class="field-error" id="rrErr" hidden>${icon('alert')}<span>${t('err_rr_reason')}</span></p>
      </div>
      <button class="btn primary" type="submit" id="rrSubmit">${icon('userCheck')}${t('rr_submit')}</button>
    </form>` : ''}
    <h2 class="sub-title" style="margin-top:30px">${t('timeline_title')}</h2>
    ${journeyHtml(r)}
    <h2 class="sub-title">${t('notes_title')}</h2>
    ${notesHtml(r)}
  </article>`;

  const form = $('#rrForm');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    const ta = $('#rrReason'), why = ta.value.trim();
    if (why.length < 10) { ta.setAttribute('aria-invalid', 'true'); $('#rrErr').hidden = false; ta.focus(); return; }
    const btn = $('#rrSubmit'); btn.disabled = true; btn.classList.add('is-busy');
    try { await DB.requestReview(r.id, why); toast(t('rr_sent')); renderTrack(r.id); }
    catch (ex) { console.error(ex); toast(t('error_generic'), 'warn'); btn.disabled = false; btn.classList.remove('is-busy'); }
  });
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

const dotsHtml = (score, total = 3) => `<span class="dots" role="img" aria-label="${esc(t('best_of', { score, total }))}">${Array.from({ length: total }, (_, i) => `<i class="${i < score ? 'on' : ''}"></i>`).join('')}</span>`;
const lessonSegments = p => `<div class="segments" style="--n:${MODULES.length}" aria-hidden="true">${MODULES.map(m => `<i class="${p.done.includes(m.id) ? 'on' : p.best[m.id] != null ? 'part' : ''}"></i>`).join('')}</div>`;

function nameForm(target) {
  setView(`
  <div class="wrap page">
    <header class="page-head">
      <h1>${t('learn_title')}</h1>
      <p>${t('learn_sub')}</p>
    </header>
    <form class="slip name-gate" id="nameForm">
      <h2 class="sub-title">${t('name_gate_title')}</h2>
      <div class="field" style="margin-bottom:10px">
        <label for="lName">${t('your_name')}</label>
        <div class="inline-row">
          <input id="lName" type="text" placeholder="${esc(t('name_ph'))}" maxlength="40" required autocomplete="given-name">
          <button class="btn primary" type="submit">${t('start_btn')}</button>
        </div>
      </div>
      <p class="hint">${t('name_hint')}</p>
    </form>
  </div>`);
  $('#nameForm').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#lName').value.trim();
    if (!n) { $('#lName').setAttribute('aria-invalid', 'true'); $('#lName').focus(); return; }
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

  setView(`
  <div class="wrap page">
    <header class="page-head">
      <h1>${t('learn_title')}</h1>
      <p>${t('learn_sub')}</p>
    </header>

    <div class="slip learner-bar">
      <div>
        <div class="hello">${t('hello')}, <b>${esc(learner.name)}</b> <button class="linkbtn" id="switchUser" type="button">${t('change_name')}</button></div>
        ${lessonSegments(p)}
        <div class="learner-meta">${t('learner_meta', { done: `<b>${p.done.length}</b>`, total: MODULES.length, avg: `<b>${p.avg}%</b>` })}</div>
      </div>
      <a class="btn ghost" href="#/progress">${icon('trophy')}${t('view_progress')}</a>
    </div>

    <ol class="syllabus">
      ${MODULES.map((m, i) => {
        const done = p.done.includes(m.id);
        const best = p.best[m.id];
        return `
        <li class="${done ? 'done' : ''}"><a href="#/learn/${m.id}">
          <span class="syl-num">${i + 1}</span>
          <span class="syl-icon">${scamIcon(m.id)}</span>
          <span class="syl-text"><b>${esc(L(m.title))}</b><span>${esc(L(m.summary))}</span></span>
          <span class="syl-score">${done ? `<span class="badge st-resolved">${t('completed_badge')}</span>` : best != null ? `${dotsHtml(best)}<br>${t('best_score')}: ${best}/3` : t('not_started')}</span>
          ${icon('arrowRight', 'syl-go')}
        </a></li>`;
      }).join('')}
    </ol>
  </div>`);

  $('#switchUser').addEventListener('click', () => { localStorage.removeItem('ck_learner'); renderLearn(); });
}

function renderModule(id) {
  const m = moduleById(id);
  if (!m) { location.hash = '#/learn'; return; }
  const flags = m.sim.segments.filter(s => s.flag).length;

  setView(`
  <div class="wrap page">
    <a class="back" href="#/learn">${icon('arrowLeft')}${t('back_to_modules')}</a>
    <header class="lesson-hero">
      <span class="syl-icon">${scamIcon(m.id)}</span>
      <div><h1>${esc(L(m.title))}</h1><p>${esc(L(m.summary))}</p></div>
    </header>

    <div class="lesson-body">
      <div class="lesson-story">
        <h2>${t('how_it_works')}</h2>
        <p>${esc(L(m.how))}</p>
      </div>
      <div class="lesson-lists">
        <div><h3>${t('red_flags')}</h3><ul class="checklist flags-list">${L(m.redFlags).map(x => `<li>${icon('flag')}<span>${esc(x)}</span></li>`).join('')}</ul></div>
        <div><h3>${t('what_to_do')}</h3><ul class="checklist todo-list">${L(m.whatToDo).map(x => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul></div>
      </div>
    </div>

    <section class="sim on-dark" aria-labelledby="simTitle">
      <div class="sim-art">${guilloche({ opacity: .14 })}</div>
      <div>
        <h2 id="simTitle">${t('sim_title')}</h2>
        <p>${t('sim_hint')}</p>
        <div class="sim-score">
          <b>${t('sim_found')}: <span id="simCount">0</span>/${flags}</b>
          <div class="segments" style="--n:${flags}" id="simSegs" aria-hidden="true">${'<i></i>'.repeat(flags)}</div>
        </div>
        <ul class="sim-log" id="simLog" aria-live="polite"></ul>
        <p class="sim-empty" id="simEmpty">${t('sim_empty')}</p>
        <div id="simWin"></div>
        <button class="btn sm on-dark-ghost" id="simAll" type="button" style="margin-top:14px">${icon('eye')}${t('sim_show_all')}</button>
      </div>
      <div class="phone">
        <div class="phone-from"><span class="av">${icon('user')}</span>${esc(L(m.sim.from))}</div>
        <div class="bubble">
          ${m.sim.segments.map((s, i) => `<button type="button" class="seg-btn" data-i="${i}">${esc(L(s))}</button>`).join('')}
        </div>
      </div>
    </section>

    <div class="slip quiz-cta">
      <div><h2>${t('quiz_cta_title')}</h2><p>${t('quiz_cta_text')}</p></div>
      <a class="btn primary lg" href="#/quiz/${m.id}">${t('take_quiz')}</a>
    </div>
  </div>`);

  const found = new Set();
  const reveal = (i, silent) => {
    const s = m.sim.segments[i];
    const btn = $(`.seg-btn[data-i="${i}"]`);
    if (s.flag) {
      if (found.has(i)) return;
      found.add(i);
      btn.classList.add('flagged');
      btn.setAttribute('aria-pressed', 'true');
      $('#simEmpty').hidden = true;
      $('#simLog').insertAdjacentHTML('beforeend', `<li>${icon('flag')}<span><q>${esc(L(s).trim())}</q> ${esc(L(s.flag))}</span></li>`);
      $('#simCount').textContent = found.size;
      $$('#simSegs i').forEach((el, k) => el.classList.toggle('on', k < found.size));
      if (found.size === flags) {
        $('#simWin').innerHTML = `<p class="sim-win">${icon('trophy')}${silent ? t('sim_all_shown') : t('sim_all_found')}</p>`;
        $('#simAll').hidden = true;
      }
    } else if (!silent && !btn.classList.contains('normal')) {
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
  const letters = LANG === 'hi' ? ['क', 'ख', 'ग', 'घ', 'ङ'] : ['A', 'B', 'C', 'D', 'E'];

  const draw = () => {
    const q = m.quiz[qi];
    setView(`
    <div class="wrap page">
      <div class="quiz">
        <a class="back" href="#/learn/${m.id}">${icon('arrowLeft')}${t('back_to_lesson')}</a>
        <div class="quiz-top"><span>${esc(L(m.title))}</span><span>${t('quiz_q_of', { n: qi + 1, total })}</span></div>
        <div class="segments" style="--n:${total}" aria-hidden="true">${m.quiz.map((_, k) => `<i class="${k < qi ? 'on' : k === qi ? 'now' : ''}"></i>`).join('')}</div>
        <h1 id="qText">${esc(L(q.q))}</h1>
        <div class="options" role="group" aria-labelledby="qText">
          ${L(q.options).map((o, i) => `<button type="button" class="option" data-i="${i}"><span class="letter" aria-hidden="true">${letters[i]}</span><span>${esc(o)}</span>${icon('check')}</button>`).join('')}
        </div>
        <div id="qFeedback" class="feedback" aria-live="polite"></div>
      </div>
    </div>`);

    $$('.option').forEach(b => b.addEventListener('click', () => {
      const pick = +b.dataset.i;
      const ok = pick === q.answer;
      if (ok) score++;
      $$('.option').forEach(x => {
        x.disabled = true;
        const k = +x.dataset.i;
        if (k === q.answer) x.classList.add('right');
        else if (k === pick) { x.classList.add('wrong'); x.querySelector('.ic').outerHTML = icon('x'); }
        else x.classList.add('dim');
      });
      const last = qi === total - 1;
      $('#qFeedback').innerHTML = `
        <div class="note ${ok ? 'success' : 'error'}">${icon(ok ? 'check' : 'info')}<p><b>${ok ? t('quiz_correct') : t('quiz_wrong')}</b> ${esc(L(q.explain))}</p></div>
        <div class="actions"><button class="btn primary lg" id="qNext" type="button">${last ? t('quiz_finish') : t('quiz_next')}${icon('arrowRight')}</button></div>`;
      $('#qNext').focus();
      $('#qNext').addEventListener('click', () => { if (last) finish(); else { qi++; draw(); $('#qText').setAttribute('tabindex', '-1'); $('#qText').focus(); } });
    }));
  };

  const finish = async () => {
    view().innerHTML = `<div class="loading" role="status">${t('loading')}</div>`;
    try {
      await DB.addAttempt({ learnerId: learner.id, learnerName: learner.name, moduleId: m.id, score, total });
    } catch (e) { console.error(e); toast(t('error_generic'), 'warn'); }
    const pass = score >= 2;
    setView(`
    <div class="wrap page">
      <div class="score-card">
        ${dotsHtml(score, total)}
        <div class="score-big" aria-hidden="true">${score}<span>/${total}</span></div>
        <h1>${score === total ? t('quiz_perfect') : pass ? t('quiz_pass') : t('quiz_fail_title')}</h1>
        <p>${t('quiz_result', { score, total })} ${pass ? t('quiz_pass_more') : t('quiz_fail')}</p>
        <div class="actions">
          <button class="btn ghost" id="retry" type="button">${icon('refresh')}${t('quiz_retry')}</button>
          <a class="btn primary" href="#/learn">${t('back_to_modules')}</a>
          <a class="btn quiet" href="#/progress">${t('view_progress')}</a>
        </div>
      </div>
    </div>`);
    $('#retry').addEventListener('click', () => renderQuiz(id));
  };

  draw();
}

async function renderProgress() {
  const learner = getLearner();
  if (!learner) return nameForm(renderProgress);
  const attempts = await DB.listAttempts(learner.id);
  const p = progressFrom(attempts);

  setView(`
  <div class="wrap page">
    <a class="back" href="#/learn">${icon('arrowLeft')}${t('back_to_modules')}</a>
    <header class="page-head"><h1>${t('progress_title')}</h1><p>${esc(learner.name)}</p></header>

    ${p.done.length === MODULES.length ? `<div class="champion">${icon('trophy')}<span>${t('champion')}</span></div>` : ''}

    <p class="progress-sentence">${t('progress_done', { done: `<b>${p.done.length}</b>`, total: `<b>${MODULES.length}</b>` })}
      ${attempts.length ? tp('progress_avg', attempts.length, { avg: `<b>${p.avg}%</b>`, n: `<b>${attempts.length}</b>` }) : t('no_history')}</p>

    <div class="progress-grid">
      <section aria-labelledby="ladderTitle">
        <h2 class="sub-title" id="ladderTitle">${t('lessons_label')}</h2>
        <ul class="ladder">
          ${MODULES.map(m => `
            <li class="${p.done.includes(m.id) ? 'done' : ''}">
              <span class="syl-icon">${scamIcon(m.id)}</span>
              <a href="#/learn/${m.id}">${esc(L(m.title))}</a>
              <span>${p.done.includes(m.id) ? `<span class="badge st-resolved">${t('completed_badge')}</span>` : p.best[m.id] != null ? dotsHtml(p.best[m.id]) : `<span class="muted small">${t('not_started')}</span>`}</span>
            </li>`).join('')}
        </ul>
      </section>
      <section aria-labelledby="histTitle">
        <h2 class="sub-title" id="histTitle">${t('history_title')}</h2>
        ${attempts.length ? `
        <div class="table-wrap"><table>
          <thead><tr><th scope="col">${t('th_module')}</th><th scope="col" class="num">${t('th_score')}</th><th scope="col">${t('th_date')}</th></tr></thead>
          <tbody>${attempts.map(a => `
            <tr><td>${esc(L(moduleById(a.moduleId)?.title))}</td>
                <td class="num"><b class="${a.score >= 2 ? 'ok' : 'bad'}">${a.score}/${a.total}</b></td>
                <td>${fmtDateTime(a.at)}</td></tr>`).join('')}
          </tbody></table></div>` : `<div class="empty">${icon('learn')}<p><b>${t('no_history')}</b>${t('no_history_cta')}</p></div>`}
      </section>
    </div>
  </div>`);
}

/* =========================================================
   FEATURE 2 — ADMIN DASHBOARD (authorised reviewers)
   NOTE: passcode login is for the hackathon demo only.
   ========================================================= */
const isAdmin = () => DB.isAdmin();
let adminFilter = { status: '', category: '', review: '', q: '' };

function adminLogin(after) {
  const fb = DB.mode === 'firebase';
  setView(`
  <div class="wrap page">
    <form class="slip admin-login" id="loginForm" novalidate>
      <div class="lock">${icon('lock')}</div>
      <h1 class="section-title">${t('admin_title')}</h1>
      <p class="muted">${fb ? t('admin_login_sub_fb') : t('admin_login_sub')}</p>
      ${fb ? `
      <div class="field" style="margin-top:22px">
        <label for="email">${t('admin_email')}</label>
        <input type="text" inputmode="email" id="email" autocomplete="username" autocapitalize="off" spellcheck="false" required>
      </div>` : ''}
      <div class="field" style="${fb ? '' : 'margin-top:22px'}">
        <label for="pass">${fb ? t('admin_password') : t('passcode')}</label>
        <input type="password" id="pass" autocomplete="current-password" required aria-describedby="loginErr">
      </div>
      <p id="loginErr" class="note error" role="alert" hidden></p>
      <button class="btn primary block" type="submit" id="loginBtn" style="margin-top:6px">${t('login_btn')}</button>
      <p class="hint" style="margin-top:14px">${fb ? t('admin_fb_hint') : t('demo_pass_hint')}</p>
    </form>
  </div>`);
  (fb ? $('#email') : $('#pass')).focus();
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#loginErr'), btn = $('#loginBtn');
    const email = fb ? $('#email').value.trim() : '';
    const pass = $('#pass').value;
    err.hidden = true;
    $$('#loginForm input').forEach(i => i.removeAttribute('aria-invalid'));
    if ((fb && !email) || !pass) {
      const target = fb && !email ? $('#email') : $('#pass');
      target.setAttribute('aria-invalid', 'true'); target.focus();
      err.innerHTML = `${icon('alert')}<p>${t('err_auth_missing')}</p>`; err.hidden = false;
      return;
    }
    btn.disabled = true; btn.classList.add('is-busy'); btn.textContent = t('signing_in');
    try {
      await DB.signIn(email, pass);
      after();
    } catch (ex) {
      const key = { 'wrong-credentials': fb ? 'err_auth_wrong' : 'wrong_pass', 'not-reviewer': 'err_auth_not_reviewer', 'too-many': 'err_auth_many', network: 'err_auth_network' }[ex.code] || 'error_generic';
      err.innerHTML = `${icon('alert')}<p>${t(key)}</p>`; err.hidden = false;
      $('#pass').setAttribute('aria-invalid', 'true'); $('#pass').select();
      btn.disabled = false; btn.classList.remove('is-busy'); btn.textContent = t('login_btn');
    }
  });
}

// If a reviewer's session ended (or rules refused access), send them back to sign in.
function isPermissionError(e) { return /permission|insufficient/i.test((e && (e.code || e.message)) || ''); }

async function renderAdmin() {
  if (!isAdmin()) return adminLogin(renderAdmin);
  let reports;
  try { reports = await DB.listReports(); }
  catch (e) { if (isPermissionError(e)) { await DB.signOut(); return adminLogin(renderAdmin); } throw e; }
  DB.syncCounts(reports.length);   // keeps the public home-page counters accurate

  const counts = Object.fromEntries(STATUSES.map(s => [s, reports.filter(r => r.status === s).length]));
  const byCat = CATEGORIES.map(c => [c, reports.filter(r => r.category === c).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...byCat.map(x => x[1]));
  const lost = reports.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  setView(`
  <div class="wrap page">
    <header class="admin-head">
      <div><h1>${t('admin_title')}</h1><p>${t('admin_sub')}${DB.adminEmail ? ` ${t('signed_in_as', { email: esc(DB.adminEmail) })}` : ''}</p></div>
      <div class="actions">
        <button class="btn sm ghost" id="seedBtn" type="button">${icon('database')}${t('load_demo')}</button>
        <button class="btn sm ghost" id="csvBtn" type="button">${icon('download')}${t('export_csv')}</button>
        <button class="btn sm quiet" id="logoutBtn" type="button">${icon('logout')}${t('logout')}</button>
      </div>
    </header>

    ${defenceBanner(reports)}

    <section class="kpis" aria-label="${esc(t('filter_status'))}">
      <div class="kpi"><span>${t('total')}</span><b>${reports.length}</b></div>
      ${STATUSES.slice(0, 4).map(s => `<button class="kpi st-filter ${adminFilter.status === s ? 'on' : ''}" data-status="${s}" type="button" aria-pressed="${adminFilter.status === s}"><span class="st-${s}" style="background:none"><i class="sw"></i>${t('status_' + s)}</span><b>${counts[s]}</b></button>`).join('')}
    </section>

    <div class="admin-grid">
      <section class="slip admin-panel">
        <h2>${t('by_category')}</h2>
        <div class="bars">
          ${byCat.map(([c, n]) => `
            <div class="bar-row"><span>${t('cat_' + c)}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${(n / maxCat) * 100}%"></div></div><b>${n}</b></div>`).join('') || `<div class="empty">${icon('info')}<p>${t('no_reports')}</p></div>`}
        </div>
      </section>
      <section class="slip admin-panel money-panel">
        <div>
          <h2>${t('money_lost')}</h2>
          <div class="money-big">${money(lost)}</div>
        </div>
        <div class="money-split">
          <span><b>${counts.resolved}</b> ${t('status_resolved')}</span>
          <span><b>${counts.closed}</b> ${t('status_closed')}</span>
        </div>
      </section>
    </div>

    <div class="filters">
      <div class="field">
        <label for="fStatus">${t('filter_status')}</label>
        <select id="fStatus"><option value="">${t('all')}</option>${STATUSES.map(s => `<option value="${s}" ${adminFilter.status === s ? 'selected' : ''}>${t('status_' + s)}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label for="fCat">${t('filter_category')}</label>
        <select id="fCat"><option value="">${t('all')}</option>${CATEGORIES.map(c => `<option value="${c}" ${adminFilter.category === c ? 'selected' : ''}>${t('cat_' + c)}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label for="fReview">${t('filter_review')}</label>
        <select id="fReview"><option value="">${t('all')}</option>${['requested', 'unreviewed', ...VERDICTS].map(v => `<option value="${v}" ${adminFilter.review === v ? 'selected' : ''}>${v === 'requested' ? t('rf_requested') : v === 'unreviewed' ? t('rf_unreviewed') : t('verdict_' + v)}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label for="fQ">${t('search_label')}</label>
        <div class="search-wrap">${icon('search')}<input id="fQ" type="search" placeholder="${esc(t('search_ph'))}" value="${esc(adminFilter.q)}"></div>
      </div>
    </div>
    <div class="table-wrap">
      <table class="admin-table">
        <thead><tr><th scope="col">${t('th_id')}</th><th scope="col">${t('th_date')}</th><th scope="col">${t('th_category')}</th><th scope="col" class="num">${t('th_amount')}</th><th scope="col">${t('th_review')}</th><th scope="col">${t('th_status')}</th><th scope="col"><span class="sr-only">${t('open_btn')}</span></th></tr></thead>
        <tbody id="rows"></tbody>
      </table>
    </div>
    <p class="rows-count" id="rowsCount" aria-live="polite"></p>
  </div>`);

  const drawRows = () => {
    const q = adminFilter.q.toLowerCase();
    const list = reports.filter(r =>
      (!adminFilter.status || r.status === adminFilter.status) &&
      (!adminFilter.category || r.category === adminFilter.category) &&
      (!adminFilter.review || (adminFilter.review === 'requested' ? (r.reviewRequest && !r.review) : adminFilter.review === 'unreviewed' ? !r.review : (r.review && r.review.verdict === adminFilter.review))) &&
      (!q || r.id.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q) || (r.name || '').toLowerCase().includes(q)));
    $('#rows').innerHTML = list.length ? list.map(r => `
      <tr>
        <td><a class="id-cell" href="#/admin/${esc(r.id)}">${esc(r.id)}</a><span class="desc-snip">${esc(r.description)}</span></td>
        <td>${fmtDate(r.createdAt)}</td>
        <td>${t('cat_' + r.category)}</td>
        <td class="num">${r.amount ? money(r.amount) : '—'}</td>
        <td><span class="am-cell">${r.automated ? levelChip(r.automated) : `<span class="muted small">${t('no_auto_short')}</span>`}${r.review ? verdictBadge(r.review.verdict, 'sm') : r.reviewRequest ? pendingBadge('sm') : ''}</span></td>
        <td>${statusBadge(r.status)}</td>
        <td><a class="btn sm ghost" href="#/admin/${esc(r.id)}" aria-label="${esc(t('open_btn'))} ${esc(r.id)}">${t('open_btn')}</a></td>
      </tr>`).join('') : `<tr><td colspan="7"><div class="empty" style="margin:8px 0">${icon('search')}<p>${t('no_reports')}</p></div></td></tr>`;
    $('#rowsCount').textContent = t('rows_count', { n: list.length, total: reports.length });
  };
  drawRows();

  $('#fStatus').addEventListener('change', e => { adminFilter.status = e.target.value; renderAdmin(); });
  $('#fCat').addEventListener('change', e => { adminFilter.category = e.target.value; drawRows(); });
  $('#fReview').addEventListener('change', e => { adminFilter.review = e.target.value; drawRows(); });
  $('#fQ').addEventListener('input', e => { adminFilter.q = e.target.value; drawRows(); });
  $$('.st-filter').forEach(b => b.addEventListener('click', () => {
    adminFilter.status = adminFilter.status === b.dataset.status ? '' : b.dataset.status; renderAdmin();
  }));
  $('#logoutBtn').addEventListener('click', async () => { await DB.signOut(); toast(t('signed_out')); location.hash = '#/'; });
  $('#seedBtn').addEventListener('click', async () => {
    const b = $('#seedBtn'); b.disabled = true;
    try { await DB.seedDemo(); toast(t('demo_loaded')); renderAdmin(); }
    catch (e) { console.error(e); toast(t('error_generic'), 'warn'); b.disabled = false; }
  });
  $('#csvBtn').addEventListener('click', () => exportCsv(reports));
}

function exportCsv(reports) {
  const cols = ['id', 'kind', 'createdAt', 'category', 'status', 'amount', 'incidentDate', 'name', 'contact', 'description',
    'automated_score', 'automated_level', 'review_requested', 'manual_verdict', 'manual_reason', 'reviewed_at'];
  const val = (r, c) => ({
    automated_score: r.automated ? r.automated.score : '', automated_level: r.automated ? r.automated.level : '',
    review_requested: r.reviewRequest ? r.reviewRequest.reason : '', manual_verdict: r.review ? r.review.verdict : '',
    manual_reason: r.review ? r.review.reason : '', reviewed_at: r.review ? r.review.at : ''
  }[c] ?? r[c]);
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.join(','), ...reports.map(r => cols.map(c => cell(val(r, c))).join(','))].join('\n');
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
  if (!r) {
    setView(`<div class="wrap page"><a class="back" href="#/admin">${icon('arrowLeft')}${t('back')}</a><div class="empty" role="alert">${icon('search')}<p><b>${t('track_not_found_title', { id: esc(String(id).toUpperCase()) })}</b>${t('track_not_found')}</p></div></div>`);
    return;
  }
  const ev = typeof r.evidence === 'string' && r.evidence.startsWith('data:image/') ? r.evidence : null;
  const moved = recentMove();
  const movedHere = moved && moved.id === r.id;

  setView(`
  <div class="wrap page">
    <div class="actions" style="justify-content:space-between;margin-bottom:8px">
      <a class="back" href="#/admin">${icon('arrowLeft')}${t('back')}</a>
      <a class="btn sm ghost" href="#/admin/defence">${icon('admin')}${t('view_defence')}</a>
    </div>
    ${movedHere ? `<div class="note ${moved.side === 'jarvis' ? 'success' : 'warn'}" role="status" style="margin-bottom:18px">${icon(moved.side === 'jarvis' ? 'check' : 'alert')}<p><b>${t('moved_callout_' + moved.side)}</b> <a href="#/admin/defence">${t('view_defence')}</a></p></div>` : ''}
    <div class="case-head" style="margin-bottom:0">
      <div><small>${t('tracking_id')}</small><div class="tracking-id sm">${esc(r.id)}</div></div>
      ${statusBadge(r.status, 'lg')}
    </div>
    ${caseMeta(r, true)}

    <h2 class="sub-title" style="margin-top:28px">${t('results_title')}</h2>
    ${reviewPair(r)}

    <div class="case-layout" style="margin-top:28px">
      <div class="stack">
        <section class="slip">
          <h2 class="sub-title">${t('description')}</h2>
          <div class="desc-box">${esc(r.description)}</div>
          <h2 class="sub-title" style="margin-top:24px">${t('evidence')}</h2>
          ${ev ? `<a href="${ev}" target="_blank" rel="noopener"><img class="evidence-img" src="${ev}" alt="${esc(r.evidenceName || t('evidence'))}"></a>` : `<div class="empty">${icon('image')}<p>${t('no_evidence')}</p></div>`}
        </section>
        <section class="slip">
          <h2 class="sub-title">${t('timeline_title')}</h2>
          ${journeyHtml(r)}
          <h2 class="sub-title">${t('notes_title')}</h2>
          ${notesHtml(r)}
        </section>
      </div>

      <form class="slip update-form" id="updForm" novalidate>
        <h2 class="sub-title">${t('update_title')}</h2>
        <fieldset class="verdict-pick">
          <legend class="field-label">${t('classify_title')}</legend>
          <p class="hint" style="margin:-2px 0 10px">${t('classify_hint')}</p>
          ${VERDICTS.map(v => `
            <label><input type="radio" name="uVerdict" value="${v}" ${r.review && r.review.verdict === v ? 'checked' : ''}>
              <span>${verdictBadge(v)}<small>${t('verdict_desc_' + v)}</small></span></label>`).join('')}
        </fieldset>
        <div class="field">
          <label for="uReason">${t('classify_reason')}</label>
          <textarea id="uReason" rows="3" maxlength="1000" aria-describedby="uReasonErr" placeholder="${esc(t('classify_reason_ph'))}">${esc(r.review ? r.review.reason : '')}</textarea>
          <p class="field-error" id="uReasonErr" hidden>${icon('alert')}<span>${t('err_classify_reason')}</span></p>
        </div>
        <fieldset class="status-pick">
          <legend class="field-label">${t('new_status')}</legend>
          ${STATUSES.map(s => `
            <label><input type="radio" name="uStatus" value="${s}" ${s === r.status ? 'checked' : ''}>
              <span>${statusBadge(s)}${s === r.status ? `<small>${t('current_status')}</small>` : ''}</span></label>`).join('')}
        </fieldset>
        <div class="note info" id="autoStatus" hidden style="margin:-8px 0 18px"></div>
        <div class="field">
          <label for="uNote">${t('note_label')}</label>
          <textarea id="uNote" rows="3" placeholder="${esc(t('note_ph'))}" maxlength="600"></textarea>
          <span class="hint">${t('note_hint')}</span>
        </div>
        <button class="btn primary block" type="submit" id="uSave">${t('save_update')}</button>
      </form>
    </div>
  </div>`);

  // Choosing a verdict pre-selects the matching status (the reviewer can still change it).
  const statusFor = v => v === 'legitimate' ? 'cleared'
    : v === 'inconclusive' ? 'under_review'
    : (['in_progress', 'resolved', 'closed'].includes(r.status) ? r.status : r.kind === 'review' ? 'resolved' : 'in_progress');
  $$('input[name="uVerdict"]').forEach(inp => inp.addEventListener('change', () => {
    const st = statusFor(inp.value);
    const radio = $(`input[name="uStatus"][value="${st}"]`);
    if (radio) radio.checked = true;
    const n = $('#autoStatus');
    n.innerHTML = `${icon('info')}<p>${t('auto_status_note', { status: t('status_' + st) })}</p>`;
    n.hidden = false;
  }));
  $('#uReason').addEventListener('input', () => { $('#uReasonErr').hidden = true; $('#uReason').removeAttribute('aria-invalid'); });

  $('#updForm').addEventListener('submit', async e => {
    e.preventDefault();
    const status = $('input[name="uStatus"]:checked').value, note = $('#uNote').value.trim();
    const vInput = $('input[name="uVerdict"]:checked');
    const verdict = vInput ? vInput.value : '';
    const reason = $('#uReason').value.trim();
    const verdictChanged = !!verdict && (!r.review || r.review.verdict !== verdict || r.review.reason !== reason);
    if (verdictChanged && reason.length < 3) {
      $('#uReasonErr').hidden = false; $('#uReason').setAttribute('aria-invalid', 'true'); $('#uReason').focus(); return;
    }
    if (!verdictChanged && status === r.status && !note) { toast(t('err_note'), 'warn'); $('#uNote').focus(); return; }
    const before = defenceSide(r);
    const b = $('#uSave'); b.disabled = true; b.classList.add('is-busy');
    try {
      const updated = await DB.updateReport(r.id, { status, note, verdict: verdictChanged ? verdict : undefined, reason });
      const after = defenceSide(updated);
      if (after !== before || verdictChanged) { markMoved(r.id, after); toast(t(after === 'jarvis' ? 'moved_jarvis' : 'moved_ultron')); }
      else toast(t('saved'));
      renderAdminReport(r.id);
    } catch (ex) {
      if (isPermissionError(ex)) { toast(t('err_session'), 'warn'); await DB.signOut(); return adminLogin(() => renderAdminReport(r.id)); }
      console.error(ex);
      toast(t('error_generic'), 'warn'); b.disabled = false; b.classList.remove('is-busy');
    }
  });
}

/* =========================================================
   PHASE 2 — J.A.R.V.I.S. vs U.L.T.R.O.N. — DIGITAL DEFENCE PROTOCOL
   J.A.R.V.I.S.  = reviewed and cleared (manual verdict: legitimate)
   U.L.T.R.O.N.  = suspicious, inconclusive or not yet reviewed
   ========================================================= */
function threatOf(reports) {
  const total = reports.length;
  const open = reports.filter(r => defenceSide(r) === 'ultron' && isOpenCase(r)).length;
  const index = total ? Math.round((open / total) * 100) : 0;
  const band = index >= 75 ? 'critical' : index >= 50 ? 'high' : index >= 25 ? 'guarded' : 'low';
  return { total, open, index, band };
}

function defenceBanner(reports) {
  const j = reports.filter(r => defenceSide(r) === 'jarvis').length;
  const u = reports.length - j;
  const th = threatOf(reports);
  const pct = reports.length ? (j / reports.length) * 100 : 50;
  return `
  <a class="dbanner" href="#/admin/defence">
    <span class="dbanner-title"><b>${t('defence_title')}</b><span>${t('threat_title')}: <em class="tb-${th.band}">${t('threat_' + th.band)} ${th.index}</em></span></span>
    <span class="dbanner-vs">
      <span class="vs-j"><b>J.A.R.V.I.S.</b> ${j}</span>
      <span class="vs-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <span class="vs-u">${u} <b>U.L.T.R.O.N.</b></span>
    </span>
    <span class="dbanner-go">${t('view_defence')}${icon('arrowRight')}</span>
  </a>`;
}

/* ---------- Doomsday command-centre visuals (original artwork, no film assets) ---------- */
// J.A.R.V.I.S. emblem: a calm, nested hexagon "shield core"
const jarvisEmblem = () => `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M32 3 57 17.5v29L32 61 7 46.5v-29Z" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".55"/>
  <path d="M32 11 50 21.5v21L32 53 14 42.5v-21Z" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M32 20 41 25.2v10.6L32 41l-9-5.2V25.2Z" fill="currentColor" opacity=".9"/>
  <circle cx="32" cy="3" r="2" fill="currentColor"/><circle cx="57" cy="46.5" r="2" fill="currentColor"/><circle cx="7" cy="46.5" r="2" fill="currentColor"/>
</svg>`;
// U.L.T.R.O.N. emblem: a fractured, jagged shard ring
const ultronEmblem = () => `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M32 2 38 14 51 9 47 22 62 26 50 34 58 46 44 45 42 60 32 50 22 60 20 45 6 46 14 34 2 26 17 22 13 9 26 14Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
  <path d="M32 18 40 28 37 41H27L24 28Z" fill="currentColor" opacity=".9"/>
  <path d="M27 31h10" stroke="#1A0603" stroke-width="2.4"/>
</svg>`;

// 270° arc gauge for the threat index
function threatDial(th) {
  const cx = 120, cy = 120, r = 92;
  const pt = (deg, rad = r) => [cx + rad * Math.cos(deg * Math.PI / 180), cy + rad * Math.sin(deg * Math.PI / 180)];
  const arc = (a0, a1, rad = r) => {
    const [x0, y0] = pt(a0, rad), [x1, y1] = pt(a1, rad);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${rad} ${rad} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const start = 135, sweep = 270, at = v => start + (sweep * v) / 100;
  const bands = [[0, 25, '#3FD6B1'], [25, 50, '#E8C547'], [50, 75, '#FF8A3D'], [75, 100, '#FF3B2F']];
  const ticks = Array.from({ length: 21 }, (_, i) => {
    const a = at(i * 5), [x0, y0] = pt(a, r + 12), [x1, y1] = pt(a, r + (i % 5 ? 17 : 22));
    return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`;
  }).join('');
  const [nx, ny] = pt(at(th.index), r - 34);
  return `<svg class="dial" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
    <g class="dial-ticks">${ticks}</g>
    <path d="${arc(start, start + sweep)}" class="dial-track"/>
    ${bands.map(([a, b, c]) => `<path d="${arc(at(a) + 1, at(b) - 1)}" stroke="${c}" class="dial-band"/>`).join('')}
    <path d="${arc(start, at(Math.max(1, th.index)))}" class="dial-fill"/>
    <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" class="dial-needle"/>
    <circle cx="${cx}" cy="${cy}" r="7" class="dial-hub"/>
  </svg>`;
}

function defenceItem(r, moved) {
  const isMoved = moved && moved.id === r.id;
  const reason = r.review ? r.review.reason : r.reviewRequest ? r.reviewRequest.reason : r.description;
  return `
  <li><a class="ditem ${isMoved ? 'is-moved' : ''}" href="#/admin/${esc(r.id)}">
    <span class="ditem-top">
      <span class="ditem-id">${esc(r.id)}</span>
      ${isMoved ? `<span class="moved-tag">${t('just_moved')}</span>` : ''}
      ${statusBadge(r.status)}
    </span>
    <span class="ditem-pair">
      <span class="ditem-auto" title="${esc(t('auto_title'))}">${icon('cpu')}${r.automated ? levelChip(r.automated) : `<span class="dim">${t('no_auto_short')}</span>`}</span>
      <span class="ditem-man" title="${esc(t('manual_title'))}">${icon('userCheck')}${r.review ? verdictBadge(r.review.verdict, 'sm') : r.reviewRequest ? pendingBadge('sm') : `<span class="dim">${t('review_none')}</span>`}</span>
    </span>
    <span class="ditem-reason">${esc(String(reason || '').slice(0, 150))}${String(reason || '').length > 150 ? '…' : ''}</span>
  </a></li>`;
}


const embers = (n = 14) => `<span class="embers" aria-hidden="true">${Array.from({ length: n }, (_, i) =>
  `<i style="--x:${(i * 37) % 100}%;--d:${(i * 0.53) % 4}s;--s:${3.2 + (i % 5) * 0.6}s;--z:${2 + (i % 3)}px"></i>`).join('')}</span>`;

function fmtElapsed(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
  const p2 = v => String(v).padStart(2, '0');
  return `${d ? t('doom_days', { n: d }) + ' ' : ''}${p2(h)}:${p2(m)}:${p2(s2)}`;
}

// Cinematic opening — once per tab session, skippable, never with reduced motion
function playDoomIntro(th, total, force = false) {
  if (reducedMotion()) return;
  if (!force && sessionStorage.getItem('ck_doom_intro')) return;
  try { sessionStorage.setItem('ck_doom_intro', '1'); } catch (e) { /* storage off */ }
  const old = document.getElementById('doomIntro'); if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'doomIntro'; el.className = 'doom-intro';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('doom_intro_title'));
  el.innerHTML = `
    <div class="di-core">
      <div class="di-emblems"><span class="di-j">${jarvisEmblem()}</span><span class="di-x">vs</span><span class="di-u">${ultronEmblem()}</span></div>
      <ol class="di-lines">
        <li>${t('doom_intro_1')}</li>
        <li>${t('doom_intro_2', { n: total })}</li>
        <li>${t('doom_intro_3')}</li>
        <li class="di-th tb-${th.band}">${t('doom_intro_4', { band: t('threat_' + th.band), n: th.index })}</li>
      </ol>
      <h2 class="di-title">${t('doom_intro_title')}</h2>
      <p class="di-sub">${t('doom_intro_engaged')}</p>
    </div>
    <button type="button" class="di-skip">${t('doom_skip')}</button>`;
  document.body.appendChild(el);
  const close = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => el.remove(), 450); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') close(); };
  el.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  setTimeout(close, 3600);
  $('.di-skip', el).focus({ preventScroll: true });
}

async function renderDefence() {
  if (!isAdmin()) return adminLogin(renderDefence);
  let reports;
  try { reports = await DB.listReports(); }
  catch (e) { if (isPermissionError(e)) { await DB.signOut(); return adminLogin(renderDefence); } throw e; }

  const moved = recentMove();
  const jarvis = reports.filter(r => defenceSide(r) === 'jarvis')
    .sort((a, b) => (b.review.at || '').localeCompare(a.review.at || ''));
  const ultron = reports.filter(r => defenceSide(r) === 'ultron');
  const groups = {
    awaiting: ultron.filter(r => ultronGroup(r) === 'awaiting')
      .sort((a, b) => (!!b.reviewRequest - !!a.reviewRequest) || (b.automated ? b.automated.score : -1) - (a.automated ? a.automated.score : -1)),
    inconclusive: ultron.filter(r => ultronGroup(r) === 'inconclusive'),
    suspicious: ultron.filter(r => ultronGroup(r) === 'suspicious').sort((a, b) => isOpenCase(b) - isOpenCase(a))
  };
  const th = threatOf(reports);
  // Network control uses the same measure as the threat level: secured vs still-open threats
  const control = reports.length ? 100 - th.index : 50;
  const status = th.band === 'low' || th.band === 'guarded' ? 'jarvis' : 'ultron';

  // automated vs manual
  const withBoth = reports.filter(r => r.automated && r.review);
  const cmpCount = k => withBoth.filter(r => comparison(r) === k).length;
  const decided = withBoth.filter(r => r.review.verdict !== 'inconclusive');
  const agree = decided.filter(r => ['confirmed', 'agree_clean'].includes(comparison(r))).length;
  const autoRows = ['high', 'medium', 'low', 'none', 'na'];
  const manCols = [...VERDICTS, 'unreviewed'];
  const autoKey = r => (r.automated ? r.automated.level : 'na');
  const manKey = r => (r.review ? r.review.verdict : 'unreviewed');
  const cell = (a, m) => reports.filter(r => autoKey(r) === a && manKey(r) === m).length;
  const isFP = (a, m) => ['high', 'medium'].includes(a) && m === 'legitimate';
  const isMiss = (a, m) => ['low', 'none'].includes(a) && m === 'suspicious';
  const now = new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  const openThreats = ultron.filter(isOpenCase).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const oldest = openThreats[0];
  const alertMode = th.band === 'high' || th.band === 'critical';

  setView(`
  <div class="doom-stage ${alertMode ? 'red-alert' : 'stable'}">
    <div class="doom-fx" aria-hidden="true"></div>
    ${alertMode ? '<div class="alert-vignette" aria-hidden="true"></div>' : ''}
    <div class="siren ${alertMode ? 'siren-red' : 'siren-calm'}" role="status">
      <span class="siren-track">${Array.from({ length: 6 }, () => `<span>${alertMode ? t('doom_redalert', { n: th.open }) : t('doom_stable', { n: th.open })}</span>`).join('')}</span>
    </div>
    <div class="wrap page defence">
      <div class="doom-bar">
        <a class="back" href="#/admin">${icon('arrowLeft')}${t('back')}</a>
        <span class="doom-live"><i></i>${t('doom_live')}<span>${t('doom_last_scan', { time: now })}</span></span>
        <div class="actions">
          <button class="btn sm doom-btn" id="seedBtn" type="button">${icon('database')}${t('load_demo')}</button>
          <button class="btn sm doom-btn" id="refreshBtn" type="button">${icon('refresh')}${t('refresh')}</button>
          <button class="btn sm doom-btn" id="replayBtn" type="button">${icon('sparkle')}${t('doom_replay')}</button>
        </div>
      </div>

      <header class="def-head">
        <p class="doom-kicker">${t('doom_kicker')}</p>
        <h1>${t('defence_title')}</h1>
        <p>${t('defence_sub')}</p>
      </header>

      <section class="doom-war" aria-label="${esc(t('doom_control'))}">
        <div class="war-side war-j">
          <span class="war-emblem">${jarvisEmblem()}</span>
          <span class="war-name">J.A.R.V.I.S.</span>
          <span class="war-sub">${t('jarvis_sub')}</span>
          <b class="war-count">${jarvis.length}</b>
        </div>

        <div class="threat tb-${th.band}" role="img" aria-label="${esc(t('threat_title'))}: ${esc(t('threat_' + th.band))}, ${th.index}/100">
          <div class="radar" aria-hidden="true"></div>
          ${threatDial(th)}
          <div class="threat-core">
            <span class="threat-label">${t('threat_title')}</span>
            <b class="threat-num">${th.index}</b>
            <span class="threat-band">${t('threat_' + th.band)}</span>
          </div>
          <p class="threat-formula">${t('threat_formula', { open: th.open, total: th.total })}</p>
          <details class="threat-how"><summary>${t('threat_how')}</summary><p>${t('threat_how_text')}</p></details>
        </div>

        <div class="war-side war-u">
          ${embers(16)}
          <span class="war-emblem">${ultronEmblem()}</span>
          <span class="war-name glitch" data-text="U.L.T.R.O.N.">U.L.T.R.O.N.</span>
          <span class="war-sub">${t('ultron_sub')}</span>
          <b class="war-count">${ultron.length}</b>
        </div>

        <div class="doom-clock ${oldest ? '' : 'stopped'}">
          <span class="dc-label">${icon('alert')}${t('doom_clock')}</span>
          ${oldest
            ? `<span class="dc-text">${t('doom_clock_text', { id: `<a href="#/admin/${esc(oldest.id)}">${esc(oldest.id)}</a>` })}</span>
               <b class="dc-time" id="doomClock" data-since="${esc(oldest.createdAt)}">${fmtElapsed(Date.now() - new Date(oldest.createdAt))}</b>`
            : `<span class="dc-text">${t('doom_clock_none')}</span><b class="dc-time">00:00:00</b>`}
        </div>

        <div class="war-control">
          <div class="control-labels"><span>${t('doom_control')}</span><span class="control-verdict cv-${status}">${t('doom_status_' + status)}</span></div>
          <div class="control-bar" role="img" aria-label="${esc(t('doom_control'))}: J.A.R.V.I.S. ${control}%, U.L.T.R.O.N. ${100 - control}%">
            <i class="cb-j" style="width:${control}%"><span>${control}%</span></i>
            <i class="cb-spark" style="left:${control}%"></i>
            <i class="cb-u"><span>${100 - control}%</span></i>
          </div>
        </div>
      </section>

      <section class="def-panels">
        <section class="dpanel dp-jarvis" aria-labelledby="jTitle">
          <header class="dp-head">
            <span class="dp-mark">${jarvisEmblem()}</span>
            <div><h2 id="jTitle">J.A.R.V.I.S.</h2><p>${t('jarvis_sub')}</p></div>
            <b class="dp-count">${jarvis.length}</b>
          </header>
          ${jarvis.length ? `<ul class="dlist">${jarvis.map(r => defenceItem(r, moved)).join('')}</ul>` : `<p class="dp-empty">${t('jarvis_empty')}</p>`}
        </section>
        <section class="dpanel dp-ultron" aria-labelledby="uTitle">
          ${embers(10)}
          <header class="dp-head">
            <span class="dp-mark">${ultronEmblem()}</span>
            <div><h2 id="uTitle">U.L.T.R.O.N.</h2><p>${t('ultron_sub')}</p></div>
            <b class="dp-count">${ultron.length}</b>
          </header>
          ${ultron.length ? ['awaiting', 'inconclusive', 'suspicious'].filter(g => groups[g].length).map(g => `
            <h3 class="dp-group grp-${g}">${t('grp_' + g)} <span>${groups[g].length}</span></h3>
            <ul class="dlist">${groups[g].map(r => defenceItem(r, moved)).join('')}</ul>`).join('') : `<p class="dp-empty">${t('ultron_empty')}</p>`}
        </section>
      </section>

      <section class="def-compare" aria-labelledby="cmpTitle">
        <div class="cmp-head">
          <span class="cmp-vs">${icon('cpu')}<b>${t('doom_machine')}</b><em>vs</em><b>${t('doom_human')}</b>${icon('userCheck')}</span>
          <h2 id="cmpTitle">${t('cmp_title')}</h2>
          <p>${t('cmp_sub')}</p>
        </div>
        <div class="metrics">
          ${[['false_positive', 'm_false_positive'], ['confirmed', 'm_confirmed'], ['missed', 'm_missed'], ['inconclusive', 'm_inconclusive']].map(([k, key]) => `
            <div class="metric mt-${k}"><b>${cmpCount(k)}</b><span>${t(key)}</span><small>${t(key + '_d')}</small></div>`).join('')}
        </div>
        <p class="agreement">${decided.length ? t('agreement', { pct: Math.round((agree / decided.length) * 100), n: decided.length }) : t('agreement_none')}</p>
        <div class="table-wrap">
          <table class="matrix">
            <caption class="sr-only">${t('matrix_caption')}</caption>
            <thead><tr><th scope="col">${icon('cpu')} ${t('mx_auto')}</th>${manCols.map(m => `<th scope="col" class="num">${m === 'unreviewed' ? t('mx_unreviewed') : t('verdict_' + m)}</th>`).join('')}</tr></thead>
            <tbody>${autoRows.map(a => `<tr><th scope="row">${a === 'na' ? t('mx_na') : t('risk_' + a)}</th>${manCols.map(m => {
              const n = cell(a, m);
              return `<td class="num ${n && isFP(a, m) ? 'mx-fp' : ''} ${n && isMiss(a, m) ? 'mx-miss' : ''} ${n ? '' : 'mx-zero'}">${n}</td>`;
            }).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
        <p class="mx-legend"><span class="lg-fp"></span>${t('m_false_positive_d')} <span class="lg-miss"></span>${t('m_missed_d')}</p>
        <div class="limits">${icon('info')}<p><b>${t('limits_title')}</b><br>${t('limits_text')}</p></div>
      </section>
    </div>
  </div>`);

  $('#refreshBtn').addEventListener('click', () => renderDefence());
  $('#replayBtn').addEventListener('click', () => playDoomIntro(th, reports.length, true));
  const clock = $('#doomClock');
  if (clock) {
    const since = new Date(clock.dataset.since).getTime();
    window.__doomTimer = setInterval(() => {
      if (!clock.isConnected) { clearInterval(window.__doomTimer); window.__doomTimer = null; return; }
      clock.textContent = fmtElapsed(Date.now() - since);
    }, 1000);
  }
  playDoomIntro(th, reports.length);
  $('#seedBtn').addEventListener('click', async () => {
    const b = $('#seedBtn'); b.disabled = true;
    try { await DB.seedDemo(); toast(t('demo_loaded')); renderDefence(); }
    catch (e) { console.error(e); toast(t('error_generic'), 'warn'); b.disabled = false; }
  });
}

/* =========================================================
   START
   ========================================================= */
(async function start() {
  setLang(LANG);
  paintShellOnce();
  setupTooltips();
  await DB.init();
  applyShellText();

  $('#langBtn').addEventListener('click', () => {
    setLang(LANG === 'en' ? 'hi' : 'en');
    applyShellText();
    router();
  });

  window.addEventListener('hashchange', router);
  router();
})();
