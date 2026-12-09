/* =========================================================
   CyberKavach — Database layer
   ---------------------------------------------------------
   • If Firebase keys are set in firebase-config.js → uses
     Cloud Firestore (real online database).
   • Otherwise → uses the browser's localStorage (demo mode).
   The rest of the app only calls DB.xxx() and never needs to
   know which one is active.

   Firestore collections:
     reports    (doc id = tracking ID, e.g. CK-7Q2M4A)
                  kind:          'fraud' (report) | 'review' (dispute of a checker result)
                  automated:     snapshot of the rule-based result at report time —
                                 NEVER changed afterwards (enforced by firestore.rules)
                  reviewRequest: { reason, at } — citizen asked for a manual review
                  review:        { verdict: suspicious|legitimate|inconclusive,
                                   reason, by, at } — the reviewer's manual decision
     attempts   (quiz attempts)
     meta/stats (public counters: checks, reports, attempts)
     admins     (doc id = reviewer's Firebase Auth UID — the
                 allow-list. Create these in the Firebase console.)

   Reviewer login:
     • Firebase mode → Firebase Authentication (email + password).
       Only accounts listed in /admins can read or change reports;
       this is enforced by firestore.rules, not by this file.
     • Demo mode     → the demo passcode in firebase-config.js.
       Data never leaves the browser in demo mode.
   ========================================================= */

const DB = (() => {
  const FB_VERSION = '10.12.2';
  let mode = 'local';          // 'local' | 'firebase'
  let fs = null;               // Firestore instance
  let auth = null;             // Firebase Auth instance
  let adminUser = null;        // { uid, email } when a reviewer is signed in
  let failed = false;

  const hasConfig = () => {
    const c = window.FIREBASE_CONFIG;
    return !!(c && c.apiKey && !String(c.apiKey).startsWith('PASTE'));
  };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }

  // stop a Firestore call from hanging forever if keys/network are wrong
  function withTimeout(promise, ms = 10000) {
    return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('Database timeout')), ms))]);
  }

  async function init() {
    if (hasConfig()) {
      try {
        await loadScript(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-app-compat.js`);
        await loadScript(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-firestore-compat.js`);
        await loadScript(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-auth-compat.js`);
        firebase.initializeApp(window.FIREBASE_CONFIG);
        fs = firebase.firestore();
        auth = firebase.auth();
        mode = 'firebase';
        // Sign-in lasts for this browser tab only (safer on shared computers).
        try { await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION); } catch (e) { console.warn(e); }
        // Wait for Firebase to restore an existing session before the first page renders.
        await withTimeout(new Promise(resolve => {
          const stop = auth.onAuthStateChanged(async user => { stop(); await refreshAdmin(user); resolve(); });
        }), 10000).catch(e => console.warn(e));
        return;
      } catch (e) {
        console.warn('Firebase failed, falling back to local storage:', e);
        failed = true;
      }
    }
    mode = 'local';
    seedLocalOnce();
  }

  /* ---------- localStorage helpers ---------- */
  const LS = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; } },
    set(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); }
      catch (e) { throw new Error('Browser storage is full. Try a smaller image.'); }
    }
  };

  /* ---------- IDs ---------- */
  function newTrackingId() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let id = 'CK-';
    for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return id;
  }

  /* =========================================================
     REPORTS
     ========================================================= */
  async function addReport(data) {
    const now = new Date().toISOString();
    const report = {
      ...data,
      id: newTrackingId(),
      status: 'submitted',
      notes: [],
      createdAt: now,
      updatedAt: now
    };
    if (mode === 'firebase') {
      const batch = fs.batch();
      batch.set(fs.collection('reports').doc(report.id), report);
      batch.set(statsRef(), { reports: firebase.firestore.FieldValue.increment(1) }, { merge: true });
      await withTimeout(batch.commit());
    } else {
      const all = LS.get('ck_reports', []);
      all.unshift(report);
      LS.set('ck_reports', all);
    }
    return report.id;
  }

  async function getReport(id) {
    id = String(id || '').trim().toUpperCase();
    if (!id) return null;
    if (mode === 'firebase') {
      const doc = await withTimeout(fs.collection('reports').doc(id).get());
      return doc.exists ? doc.data() : null;
    }
    return LS.get('ck_reports', []).find(r => r.id === id) || null;
  }

  async function listReports() {
    if (mode === 'firebase') {
      const snap = await withTimeout(fs.collection('reports').orderBy('createdAt', 'desc').get());
      return snap.docs.map(d => d.data());
    }
    return LS.get('ck_reports', []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // Reviewer: change status, add a progress note and/or record a manual verdict.
  // The automated snapshot is never touched here.
  async function updateReport(id, { status, note, verdict, reason }) {
    const report = await getReport(id);
    if (!report) throw new Error('Report not found');
    const now = new Date().toISOString();
    const notes = (report.notes || []).slice();
    const patch = { status: status || report.status, updatedAt: now };
    if (verdict) {
      patch.review = { verdict, reason, by: adminUser ? adminUser.email : 'reviewer', at: now };
      notes.push({ event: 'classified', verdict, text: reason, status: patch.status, at: now });
    }
    if (note || !verdict) notes.push({ text: note || '', status: patch.status, at: now });
    patch.notes = notes;
    if (mode === 'firebase') {
      await withTimeout(fs.collection('reports').doc(report.id).update(patch));
    } else {
      const all = LS.get('ck_reports', []);
      const i = all.findIndex(r => r.id === report.id);
      all[i] = { ...all[i], ...patch };
      LS.set('ck_reports', all);
    }
    return { ...report, ...patch };
  }

  // Citizen: ask a reviewer to look at the automated result again (once per report).
  async function requestReview(id, reason) {
    const report = await getReport(id);
    if (!report) throw new Error('Report not found');
    if (report.reviewRequest) return report;
    const now = new Date().toISOString();
    const note = { event: 'review_requested', text: reason, status: 'under_review', at: now };
    const patch = { reviewRequest: { reason, at: now }, status: 'under_review', updatedAt: now };
    if (mode === 'firebase') {
      await withTimeout(fs.collection('reports').doc(report.id).update({
        ...patch, notes: firebase.firestore.FieldValue.arrayUnion(note)
      }));
    } else {
      const all = LS.get('ck_reports', []);
      const i = all.findIndex(r => r.id === report.id);
      all[i] = { ...all[i], ...patch, notes: [...(all[i].notes || []), note] };
      LS.set('ck_reports', all);
    }
    return { ...report, ...patch, notes: [...(report.notes || []), note] };
  }

  // Freeze a checker result into the record that travels with a report.
  function snapshotOf(res, at) {
    if (!res) return null;
    return {
      engine: res.live && res.live.findings && res.live.findings.length ? 'rules+live' : 'rules',
      ruleCount: (typeof Checker !== 'undefined' && Checker.RULE_COUNT) || null,
      score: res.score, level: res.level, mode: res.mode || 'auto',
      findings: (res.findings || []).slice(0, 12).map(f => ({ id: f.id, weight: f.weight, title: f.title })),
      checkedAt: at || new Date().toISOString()
    };
  }

  /* =========================================================
     QUIZ ATTEMPTS
     ========================================================= */
  async function addAttempt(a) {
    const attempt = { ...a, at: new Date().toISOString() };
    if (mode === 'firebase') {
      const batch = fs.batch();
      batch.set(fs.collection('attempts').doc(), attempt);
      batch.set(statsRef(), { attempts: firebase.firestore.FieldValue.increment(1) }, { merge: true });
      await withTimeout(batch.commit());
    } else {
      const all = LS.get('ck_attempts', []);
      all.push(attempt);
      LS.set('ck_attempts', all);
    }
    return attempt;
  }

  async function listAttempts(learnerId) {
    let list;
    if (mode === 'firebase') {
      const snap = await withTimeout(fs.collection('attempts').where('learnerId', '==', learnerId).get());
      list = snap.docs.map(d => d.data());
    } else {
      list = LS.get('ck_attempts', []).filter(a => a.learnerId === learnerId);
    }
    return list.sort((a, b) => b.at.localeCompare(a.at));
  }

  /* =========================================================
     STATS (home page counters)
     ========================================================= */
  async function incrementChecks() {
    try {
      if (mode === 'firebase') {
        await withTimeout(statsRef()
          .set({ checks: firebase.firestore.FieldValue.increment(1) }, { merge: true }));
      } else {
        LS.set('ck_checks', LS.get('ck_checks', 0) + 1);
      }
    } catch (e) { console.warn(e); }
  }

  async function getStats() {
    if (mode === 'firebase') {
      // Reports are private, so the public home page reads counters instead of
      // listing documents. Reviewers re-sync these counts from the dashboard.
      const meta = await withTimeout(statsRef().get());
      const d = meta.exists ? meta.data() : {};
      return { checks: d.checks || 0, reports: d.reports || 0, attempts: d.attempts || 0 };
    }
    return {
      checks: LS.get('ck_checks', 0),
      reports: LS.get('ck_reports', []).length,
      attempts: LS.get('ck_attempts', []).length
    };
  }

  /* =========================================================
     SAMPLE DATA (so the dashboard isn't empty in a demo)
     ========================================================= */
  function sampleReports() {
    const day = 864e5, now = Date.now();
    const iso = d => new Date(now - d * day).toISOString();
    const date = d => iso(d).slice(0, 10);
    // Automated results for samples are produced by the real rule engine, not typed in.
    const auto = (text, d) => (typeof Checker !== 'undefined' ? snapshotOf(Checker.analyze(text, 'auto', 'en'), iso(d)) : null);
    const rev = (verdict, reason, d) => ({ verdict, reason, by: 'demo.reviewer@cyberkavach.in', at: iso(d) });

    const ITD = 'Dear Customer, your account will be blocked if PAN is not linked with Aadhaar by 31-Dec. Link now at https://www.incometax.gov.in -ITD';
    const SBI = 'ALERT: Your SBI Debit Card ending 4321 has been blocked due to suspected fraud. If not done by you, call 1800 1234 immediately. Never share OTP, PIN or CVV. -SBI';
    const POST = 'Your parcel could not be delivered due to incomplete address. Update details within 24 hours: https://indiapost-help.in/track';
    const SOC = 'Hi, this is Ravi from your society office. Please pay the maintenance of Rs 3,500 by UPI to 98XXXXXX21 before Sunday to avoid a late fee.';
    const KYC = 'Dear Customer, your SBI YONO account will be BLOCKED today. Update your PAN/KYC immediately at http://sbi-kyc-update.xyz/login';

    return [
      /* ---- the minimum demonstration: a LEGITIMATE message flagged by the rules and reported as fraud ---- */
      { id: 'CK-ITD5PN', kind: 'fraud', source: 'checker', category: 'banking', name: 'Kavita Menon', contact: 'kavita.m@example.com', incidentDate: date(1), amount: 0,
        description: `[Risk score: ${auto(ITD, 1.2)?.score ?? 35}/100]\n${ITD}\n\nThe checker flagged this so I reported it. Later my CA told me this may be the real Income Tax message.`,
        automated: auto(ITD, 1.2), riskScore: auto(ITD, 1.2)?.score ?? 35,
        reviewRequest: { reason: 'I think this is genuine. The link is incometax.gov.in, the official Income Tax website, and it does not ask for any OTP or payment.', at: iso(0.6) },
        status: 'under_review', createdAt: iso(1.2), updatedAt: iso(0.6),
        notes: [{ event: 'review_requested', text: 'I think this is genuine. The link is incometax.gov.in, the official Income Tax website, and it does not ask for any OTP or payment.', status: 'under_review', at: iso(0.6) }] },

      /* ---- already cleared: false positive confirmed by a reviewer ---- */
      { id: 'CK-SB4CLR', kind: 'review', source: 'checker', category: 'banking', name: '', contact: 'arjun.p@example.com', incidentDate: date(5), amount: 0,
        description: SBI, automated: auto(SBI, 5), riskScore: auto(SBI, 5)?.score ?? 35,
        reviewRequest: { reason: 'My card really was blocked after a suspicious transaction and the number is printed on the back of my SBI card.', at: iso(5) },
        review: rev('legitimate', 'Genuine SBI alert format. 1800 1234 is SBI’s published helpline, there is no link, and it warns against sharing OTP or PIN. The rules reacted to the words "blocked" and "immediately".', 4),
        status: 'cleared', createdAt: iso(5), updatedAt: iso(4),
        notes: [{ event: 'review_requested', text: 'My card really was blocked after a suspicious transaction and the number is printed on the back of my SBI card.', status: 'under_review', at: iso(5) },
                { event: 'classified', verdict: 'legitimate', text: 'Genuine SBI alert format. 1800 1234 is SBI’s published helpline, there is no link, and it warns against sharing OTP or PIN. The rules reacted to the words "blocked" and "immediately".', status: 'cleared', at: iso(4) }] },

      /* ---- confirmed suspicious after review ---- */
      { id: 'CK-PST8QX', kind: 'fraud', source: 'checker', category: 'phishing', name: 'Deepak Joshi', contact: '99XXXXXX03', incidentDate: date(3), amount: 0,
        description: `[Risk score: ${auto(POST, 3)?.score ?? 55}/100]\n${POST}`, automated: auto(POST, 3), riskScore: auto(POST, 3)?.score ?? 55,
        review: rev('suspicious', 'indiapost-help.in is not India Post (the official site is indiapost.gov.in). Classic redelivery-fee scam. User did not click.', 2.5),
        status: 'resolved', createdAt: iso(3), updatedAt: iso(2.5),
        notes: [{ event: 'classified', verdict: 'suspicious', text: 'indiapost-help.in is not India Post (the official site is indiapost.gov.in). Classic redelivery-fee scam. User did not click.', status: 'resolved', at: iso(2.5) }] },

      /* ---- inconclusive: stays unresolved ---- */
      { id: 'CK-SOC3MV', kind: 'review', source: 'checker', category: 'upi', name: 'Farah Khan', contact: '', incidentDate: date(2), amount: 0,
        description: SOC, automated: auto(SOC, 2), riskScore: auto(SOC, 2)?.score ?? 20,
        reviewRequest: { reason: 'This came from our society secretary, but from a number I have not seen before.', at: iso(2) },
        review: rev('inconclusive', 'Cannot confirm the number belongs to the society office. Advised the user to confirm with the secretary in person before paying.', 1.5),
        status: 'under_review', createdAt: iso(2), updatedAt: iso(1.5),
        notes: [{ event: 'review_requested', text: 'This came from our society secretary, but from a number I have not seen before.', status: 'under_review', at: iso(2) },
                { event: 'classified', verdict: 'inconclusive', text: 'Cannot confirm the number belongs to the society office. Advised the user to confirm with the secretary in person before paying.', status: 'under_review', at: iso(1.5) }] },

      /* ---- original fraud reports ---- */
      { id: 'CK-7Q2M4A', kind: 'fraud', category: 'upi', name: 'Amit Verma', contact: 'amit.v@example.com', incidentDate: date(2), amount: 4999,
        description: "Got a call saying I had won cashback. Received a collect request of ₹4,999 and entered my UPI PIN thinking I would receive money. Amount was debited.",
        review: rev('suspicious', 'Fraud transaction confirmed from bank statement.', 1.6),
        status: 'in_progress', createdAt: iso(2), updatedAt: iso(1),
        notes: [{ event: 'classified', verdict: 'suspicious', text: 'Fraud transaction confirmed from bank statement.', status: 'under_review', at: iso(1.6) },
                { text: 'Bank contacted to raise a dispute and freeze the receiving account.', status: 'in_progress', at: iso(1) }] },
      { id: 'CK-3HX9PL', kind: 'fraud', source: 'checker', category: 'banking', name: 'Sunita Rao', contact: '98XXXXXX12', incidentDate: date(4), amount: 25000,
        description: `[Risk score: ${auto(KYC, 4)?.score ?? 100}/100]\n${KYC}\n\nI clicked the link and entered my net banking login. ₹25,000 was transferred out.`,
        automated: auto(KYC, 4), riskScore: auto(KYC, 4)?.score ?? 100,
        status: 'under_review', createdAt: iso(4), updatedAt: iso(3),
        notes: [{ text: 'Assigned to reviewer. Advised user to change net banking password immediately.', status: 'under_review', at: iso(3) }] },
      { id: 'CK-9TF1ZK', kind: 'fraud', category: 'job', name: 'Rahul Singh', contact: 'rahul.s@example.com', incidentDate: date(1), amount: 12000,
        description: "Was added to a Telegram group for 'rating hotels'. Got ₹150 first, then had to pay ₹12,000 in 'tasks' to withdraw. They stopped replying.",
        status: 'submitted', createdAt: iso(1), updatedAt: iso(1), notes: [] },
      { id: 'CK-5LD8WR', kind: 'fraud', category: 'impersonation', name: '', contact: '', incidentDate: date(6), amount: 0,
        description: "Video call from someone in police uniform claiming a drugs parcel in my name. Told me I was under 'digital arrest'. I disconnected and did not pay.",
        review: rev('suspicious', '"Digital arrest" does not exist in Indian law. Known impersonation pattern.', 5.6),
        status: 'resolved', createdAt: iso(6), updatedAt: iso(5),
        notes: [{ event: 'classified', verdict: 'suspicious', text: '"Digital arrest" does not exist in Indian law. Known impersonation pattern.', status: 'in_progress', at: iso(5.6) },
                { text: 'Caller number shared with the cyber cell for blocking.', status: 'in_progress', at: iso(5.5) },
                { text: 'No money lost. Number reported and awareness material shared with user.', status: 'resolved', at: iso(5) }] },
      { id: 'CK-2NB6YE', kind: 'fraud', category: 'phishing', name: 'Neha Kapoor', contact: 'neha.k@example.com', incidentDate: date(8), amount: 18025,
        description: "Email about a failed delivery asked for a ₹25 redelivery fee at amaz0n-delivery.top. After paying, ₹18,000 more was debited from my card.",
        review: rev('suspicious', 'Look-alike domain amaz0n-delivery.top (zero instead of o). Card fraud confirmed by bank.', 7.2),
        status: 'resolved', createdAt: iso(8), updatedAt: iso(6),
        notes: [{ event: 'classified', verdict: 'suspicious', text: 'Look-alike domain amaz0n-delivery.top (zero instead of o). Card fraud confirmed by bank.', status: 'in_progress', at: iso(7.2) },
                { text: 'Card blocked by bank on our advice.', status: 'in_progress', at: iso(7) },
                { text: 'Bank reversed the unauthorised ₹18,000 charge.', status: 'resolved', at: iso(6) }] },
      { id: 'CK-8VK3JS', kind: 'fraud', category: 'otp', name: 'Mohammed Irfan', contact: '97XXXXXX45', incidentDate: date(0.5), amount: 7500,
        description: "Called a 'customer care' number from a search ad. They asked me to install AnyDesk to fix a refund. ₹7,500 was taken from my account.",
        status: 'submitted', createdAt: iso(0.4), updatedAt: iso(0.4), notes: [] },
      { id: 'CK-4PW7NC', kind: 'fraud', category: 'shopping', name: 'Priya Das', contact: 'priya.d@example.com', incidentDate: date(10), amount: 2499,
        description: 'Ordered shoes from an Instagram page that offered 70% off. Paid ₹2,499 by UPI. No delivery and the page has blocked me.',
        review: rev('suspicious', 'Fake storefront; seller account no longer exists.', 9.2),
        status: 'closed', createdAt: iso(10), updatedAt: iso(9),
        notes: [{ event: 'classified', verdict: 'suspicious', text: 'Fake storefront; seller account no longer exists.', status: 'in_progress', at: iso(9.2) },
                { text: 'Seller account reported to the platform. Closing as no further action possible from our side; complaint also registered on cybercrime.gov.in by user.', status: 'closed', at: iso(9) }] }
    ].map(r => ({ evidence: null, evidenceName: '', reviewRequest: null, ...r }));
  }

  function seedLocalOnce() {
    if (LS.get('ck_seeded', false)) return;
    LS.set('ck_reports', sampleReports());
    LS.set('ck_checks', 42);
    LS.set('ck_seeded', true);
  }

  async function seedDemo() {
    const samples = sampleReports();
    if (mode === 'firebase') {
      // Only add samples that don't exist yet — existing records (and their
      // automated results) are never overwritten.
      const existing = new Set((await withTimeout(fs.collection('reports').get())).docs.map(d => d.id));
      const batch = fs.batch();
      samples.filter(r => !existing.has(r.id)).forEach(r => batch.set(fs.collection('reports').doc(r.id), r));
      await withTimeout(batch.commit());
      await syncCounts(existing.size + samples.filter(r => !existing.has(r.id)).length);
    } else {
      const all = LS.get('ck_reports', []);
      const ids = new Set(all.map(r => r.id));
      LS.set('ck_reports', [...samples.filter(r => !ids.has(r.id)), ...all]);
    }
  }

  /* =========================================================
     REVIEWER SIGN-IN
     ========================================================= */
  const statsRef = () => fs.collection('meta').doc('stats');

  // A signed-in user is a reviewer only if /admins/{uid} exists.
  async function refreshAdmin(user) {
    adminUser = null;
    if (!user) return;
    try {
      const doc = await withTimeout(fs.collection('admins').doc(user.uid).get());
      if (doc.exists) adminUser = { uid: user.uid, email: user.email || '' };
    } catch (e) { console.warn('Reviewer check failed:', e); }
  }

  // Resolves on success. Rejects with an Error whose .code is one of:
  // 'wrong-credentials' | 'not-reviewer' | 'too-many' | 'network' | 'unknown'
  async function signIn(email, password) {
    const fail = code => { const e = new Error(code); e.code = code; return e; };
    if (mode !== 'firebase') {
      if (password && password === window.ADMIN_PASSCODE) { sessionStorage.setItem('ck_admin', '1'); return; }
      throw fail('wrong-credentials');
    }
    try {
      const cred = await withTimeout(auth.signInWithEmailAndPassword(String(email).trim(), password), 15000);
      await refreshAdmin(cred.user);
    } catch (e) {
      const c = e.code || '';
      if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login|user-disabled/.test(c)) throw fail('wrong-credentials');
      if (/too-many-requests/.test(c)) throw fail('too-many');
      if (/network/.test(c) || /timeout/i.test(e.message)) throw fail('network');
      console.error(e);
      throw fail('unknown');
    }
    if (!adminUser) { await auth.signOut(); throw fail('not-reviewer'); }
  }

  async function signOut() {
    sessionStorage.removeItem('ck_admin');
    adminUser = null;
    if (auth) { try { await auth.signOut(); } catch (e) { console.warn(e); } }
  }

  const isAdmin = () => (mode === 'firebase' ? !!adminUser : sessionStorage.getItem('ck_admin') === '1');

  // Reviewers keep the public counters honest (they can count private reports).
  async function syncCounts(reportCount) {
    if (mode !== 'firebase' || !adminUser) return;
    try {
      const attempts = await withTimeout(fs.collection('attempts').get());
      await withTimeout(statsRef().set({ reports: reportCount, attempts: attempts.size }, { merge: true }));
    } catch (e) { console.warn('Could not sync counters:', e); }
  }

  return {
    init, addReport, getReport, listReports, updateReport, requestReview, snapshotOf,
    addAttempt, listAttempts, incrementChecks, getStats, seedDemo,
    signIn, signOut, isAdmin, syncCounts,
    get adminEmail() { return adminUser ? adminUser.email : ''; },
    get mode() { return mode; }, get failed() { return failed; }
  };
})();
