/* =========================================================
   CyberKavach — Live link checks
   ---------------------------------------------------------
   Adds two outside lookups to the rule-based checker. Only the
   LINKS found in a message are sent — never the message text.

   1. Google Safe Browsing v5 (urls:search) — is this link on
      Google's list of known phishing / malware sites?
   2. RDAP (rdap.org, the successor to WHOIS) — when was the
      website's domain registered? Brand-new domains are a
      strong sign of a scam.

   Every lookup has a timeout and fails quietly ("couldn't
   check"), so the checker never depends on these services.
   ========================================================= */

const Intel = (() => {
  const T = (en, hi) => ({ en, hi });
  const TIMEOUT = 8000;
  const MAX_URLS = 5;
  const sbCache = new Map();    // url    -> { until, result }
  const ageCache = new Map();   // domain -> result (domain age doesn't change within a session)

  const sbKey = () => {
    const k = window.SAFE_BROWSING_API_KEY;
    return k && !String(k).startsWith('PASTE') ? k : null;
  };

  function withTimeout(promise, ms = TIMEOUT) {
    return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  }
  const fullUrl = u => (/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : 'http://' + u);
  const isIp = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h);

  /* ---------- Google Safe Browsing ---------- */
  // result: { status: 'listed', types: [...] } | { status: 'not_listed' } | { status: 'error' } | { status: 'off' }
  async function safeBrowsing(urls) {
    const key = sbKey();
    const out = {};
    if (!key) { urls.forEach(u => { out[u] = { status: 'off' }; }); return out; }
    const now = Date.now();
    const todo = urls.filter(u => { const c = sbCache.get(u); if (c && c.until > now) { out[u] = c.result; return false; } return true; });
    if (!todo.length) return out;
    try {
      const qs = todo.map(u => 'urls=' + encodeURIComponent(fullUrl(u))).join('&');
      const res = await withTimeout(fetch(`https://safebrowsing.googleapis.com/v5/urls:search?key=${encodeURIComponent(key)}&${qs}`));
      if (!res.ok) throw new Error('Safe Browsing HTTP ' + res.status);
      const data = await res.json();
      const hits = {};
      (data.threats || []).forEach(th => {
        const orig = todo.find(u => fullUrl(u) === th.url || u === th.url) || th.url;
        hits[orig] = [...new Set([...(hits[orig] || []), ...(th.threatTypes || [])])];
      });
      // cache for the server-given duration (negatives max 24h, as the API requires)
      const secs = Math.min(86400, parseFloat(data.cacheDuration) || 300);
      todo.forEach(u => {
        const result = hits[u] ? { status: 'listed', types: hits[u] } : { status: 'not_listed' };
        sbCache.set(u, { until: now + secs * 1000, result });
        out[u] = result;
      });
    } catch (e) {
      console.warn('Safe Browsing check failed:', e.message);
      todo.forEach(u => { out[u] = { status: 'error' }; });
    }
    return out;
  }

  /* ---------- Domain age via RDAP ---------- */
  // result: { status: 'ok', created: ISO, days } | { status: 'unknown' } | { status: 'error' } | { status: 'skip' }
  async function domainAge(domain) {
    if (!domain || isIp(domain)) return { status: 'skip' };
    if (ageCache.has(domain)) return ageCache.get(domain);
    let result;
    try {
      const res = await withTimeout(fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { headers: { Accept: 'application/rdap+json, application/json' } }));
      if (res.status === 404) result = { status: 'unknown' };
      else if (!res.ok) throw new Error('RDAP HTTP ' + res.status);
      else {
        const data = await res.json();
        const ev = (data.events || []).find(e => /registration/i.test(e.eventAction || ''));
        const created = ev && new Date(ev.eventDate);
        result = created && !isNaN(created)
          ? { status: 'ok', created: created.toISOString(), days: Math.max(0, Math.floor((Date.now() - created) / 864e5)) }
          : { status: 'unknown' };
      }
    } catch (e) {
      console.warn('Domain age check failed for', domain, '-', e.message);
      result = { status: 'error' };
    }
    if (result.status !== 'error') ageCache.set(domain, result);
    return result;
  }

  /* ---------- Findings that feed into the risk score ---------- */
  const THREAT_TEXT = {
    SOCIAL_ENGINEERING: T('a phishing page — a fake site built to steal passwords, OTPs or card details', 'फ़िशिंग पेज — पासवर्ड, OTP या कार्ड की जानकारी चुराने के लिए बनाई गई नकली साइट'),
    MALWARE: T('a site that spreads harmful software', 'ऐसी साइट जो हानिकारक सॉफ़्टवेयर फैलाती है'),
    UNWANTED_SOFTWARE: T('a site that pushes unwanted software', 'ऐसी साइट जो अनचाहा सॉफ़्टवेयर डलवाती है'),
    POTENTIALLY_HARMFUL_APPLICATION: T('a source of harmful apps', 'हानिकारक ऐप्स का स्रोत')
  };
  const threatText = type => THREAT_TEXT[type] || T('a dangerous site', 'एक ख़तरनाक साइट');

  function sbFinding(url, types) {
    const desc = types.map(threatText);
    return {
      id: 'live_sb', weight: 60, module: 'links',
      title: T('Google lists this link as dangerous', 'Google ने इस लिंक को ख़तरनाक बताया है'),
      explain: T(`Google Safe Browsing has this link on its list as ${desc.map(d => d.en).join('; ')}. Do not open it.`,
                 `Google Safe Browsing की सूची में यह लिंक ${desc.map(d => d.hi).join('; ')} के रूप में दर्ज है। इसे न खोलें।`),
      detail: url, live: true
    };
  }

  function ageFinding(domain, days) {
    const weight = days < 7 ? 30 : days < 30 ? 20 : 10;
    return {
      id: 'live_age', weight, module: 'links',
      title: days < 1 ? T('Website was created today', 'वेबसाइट आज ही बनी है')
        : T(`Website was created only ${days} day${days === 1 ? '' : 's'} ago`, `वेबसाइट सिर्फ़ ${days} दिन पहले बनी है`),
      explain: T('Scam websites are usually brand new and disappear within weeks. Real banks and companies have used the same website for years.',
                 'ठगी वाली वेबसाइटें अक्सर बिल्कुल नई होती हैं और कुछ हफ़्तों में ग़ायब हो जाती हैं। असली बैंक और कंपनियाँ सालों से एक ही वेबसाइट इस्तेमाल करती हैं।'),
      detail: domain, live: true
    };
  }

  /* ---------- Public: check every link of a checker result ---------- */
  async function check(urls) {
    const list = (urls || []).filter(u => u.ok).slice(0, MAX_URLS);
    if (!list.length) return null;
    const [sb, ages] = await Promise.all([
      safeBrowsing(list.map(u => u.url)),
      Promise.all(list.map(u => domainAge(u.domain)))
    ]);
    const rows = list.map((u, i) => ({
      url: u.url, domain: u.domain,
      isShort: (u.findings || []).some(f => f.id === 'url_short'),
      sb: sb[u.url] || { status: 'error' },
      age: ages[i]
    }));
    const findings = [];
    rows.forEach(r => {
      if (r.sb.status === 'listed' && !findings.some(f => f.id === 'live_sb')) findings.push(sbFinding(r.url, r.sb.types));
      if (r.age.status === 'ok' && r.age.days < 90 && !r.isShort && !findings.some(f => f.id === 'live_age')) findings.push(ageFinding(r.domain, r.age.days));
    });
    return { rows, findings, sbEnabled: !!sbKey() };
  }

  // Same thresholds as rules.js
  const levelFor = s => (s === 0 ? 'none' : s < 30 ? 'low' : s < 60 ? 'medium' : 'high');

  // Returns a NEW result object with live findings merged into the score.
  function merge(res, live) {
    if (!live || !live.findings.length) return { ...res, live };
    const findings = [...res.findings.filter(f => !f.live), ...live.findings].sort((a, b) => b.weight - a.weight);
    const score = Math.min(100, findings.reduce((s, f) => s + f.weight, 0));
    return { ...res, findings, score, level: levelFor(score), topModule: res.topModule || 'links', live };
  }

  return { check, merge, get sbEnabled() { return !!sbKey(); } };
})();
