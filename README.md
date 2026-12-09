# CyberKavach — Track 04: Cybersecurity & Digital Trust

A web app that helps people **check suspicious links and messages**, **report cyber fraud and track its status**, and **learn to spot scams** through lessons, a spot-the-red-flag game and quizzes. Works in **English and Hindi**.

Built with plain **HTML, CSS and JavaScript** + **Firebase Cloud Firestore** (database). No AI, no paid APIs.

---

## 1. Run it on your laptop (2 minutes)

1. Unzip the folder.
2. Double-click `index.html`. It opens in your browser and works straight away in **demo mode** (data is saved only in that browser, and 7 sample fraud reports are already loaded).

> Better option: install the **Live Server** extension in VS Code → right-click `index.html` → **Open with Live Server**.

Admin passcode: **`admin@123`** (change it in `js/firebase-config.js`).

---

## 2. Connect the real database (Firebase) — 10 minutes

1. Go to https://console.firebase.google.com → **Add project** → give it a name → you can turn Google Analytics **off** → **Create**.
2. In the left menu: **Build → Firestore Database → Create database**.
   - Choose a location close to India (e.g. `asia-south1` Mumbai).
   - Choose **Start in test mode** → **Create**.
3. Go to **Project settings** (⚙ gear icon, top-left) → scroll to **Your apps** → click the **`</>`** (Web) icon → give it a nickname → **Register app**.
4. Firebase shows a `firebaseConfig = { ... }` block. Copy the values into **`js/firebase-config.js`**, replacing the placeholder values.
5. Refresh the app. The banner at the top should turn **green: "Connected to cloud database (Firebase)."**
6. Go to **Admin → Load sample data** so the dashboard has reports to show.

**Firestore rules for the hackathon** (Firestore → Rules tab). Test mode already allows this, but it expires after 30 days:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;   // HACKATHON DEMO ONLY — open to everyone
    }
  }
}
```

⚠ These rules are open. That's fine for a hackathon demo, but say so if a judge asks (see Q&A below).

**If the banner turns red** ("Could not connect"): check that you pasted all six values correctly, that Firestore was created (step 2), and that you have internet.

---

## 3. Put it online (free)

**Easiest: Netlify Drop**
1. Go to https://app.netlify.com/drop
2. Drag the whole `cyberkavach` folder onto the page.
3. You get a public link like `https://something.netlify.app`. Share it in your submission.

(GitHub Pages or Firebase Hosting also work, since it's just static files.)

---

## 4. Project structure

```
cyberkavach/
├── index.html              ← the page shell (header, mobile tab bar, footer)
├── css/style.css           ← the whole design system (tokens at the top)
├── fonts/                  ← Anek (Ek Type), self-hosted · SIL Open Font License
└── js/
    ├── firebase-config.js  ← YOUR Firebase keys + admin passcode
    ├── i18n.js             ← all English/Hindi interface text
    ├── content.js          ← 6 lessons, quizzes, sample scam messages
    ├── rules.js            ← the checker's rule engine (32 rules)
    ├── db.js               ← database: Firebase OR browser storage
    ├── icons.js            ← line-icon set, brand mark, guilloché pattern
    └── app.js              ← all pages + navigation
```

### Design system (quick reference)

- **Concept: "the marked-up message."** A marigold highlighter marks what is wrong. It is used for suspicious phrases, the active nav item, found red flags and key numbers — nowhere decorative.
- **Colours** (top of `css/style.css`): Kavach green `#0D3A2B` (trust), sage paper `#F1F3EC`, marigold `#F4B23A` (highlighter), sindoor `#B3311B` (danger + 1930 only). Risk levels: ochre → amber → sindoor; "no signs" is green.
- **Type:** Anek — one family drawn for both Devanagari and Latin. Headlines use its width axis (wide + heavy); Hindi automatically gets larger sizes and taller line-height.
- **Guilloché** (the fine security-print lines on banknotes and cheques) appears only on "official" surfaces: hero, tracking receipt, lesson simulator, footer.
- **Radius means something:** 6px = paper documents, 10px = controls, pill = chips/badges.
- **Mobile:** a bottom tab bar (Home, Check, Report, Track, Learn) replaces the menu; Admin is in the header on desktop and in the footer ("Reviewer login").
- **Motion:** one stamp landing on the checker verdict, a short scan pass, highlighter strokes drawing in. All of it is switched off for people who set "reduce motion".

## 5. How each compulsory feature is covered

| Brief requirement | Where in the app |
|---|---|
| **1. Suspicious Content Checker** — submit URLs, emails, messages | **Check** page: type selector (Auto / Link / SMS / Email), 7 one-click examples |
| Predefined JavaScript rules, warning signs, explanatory risk indicator | `rules.js`: 32 rules, each with points + plain-language explanation; risk meter 0–100; suspicious words **highlighted inside the message**; "real website owner" shown for every link |
| **2. Fraud Reporting & Status Tracking** — category, description, optional evidence | **Report** page: 9 categories (UPI, banking/KYC, phishing, OTP, job, shopping, digital arrest, social, other), screenshot upload, tracking ID |
| Dashboard, authorised users update status + progress notes | **Admin** page (passcode): stats, chart by type, filters, search, CSV export; open a report → change status + add note |
| (Citizen can follow progress) | **Track** page: enter ID → timeline + notes from reviewers |
| **3. Awareness & Learning** — modules + simulated phishing examples | **Learn** page: 6 lessons (UPI, KYC, phishing links, OTP/AnyDesk, job/lottery, digital arrest), each with a **tap-the-red-flags** simulated message |
| Quizzes, scores, completion history, progress | 3-question quiz per lesson, saved to database; **My progress** page with completion %, average score, history table, champion badge |

**How the features connect:** a high-risk check shows **"Report this as fraud"** (form pre-filled with the message, risk score and category) and **"Learn about this scam"** (opens the matching lesson).

---

## 6. Demo script (about 4 minutes)

1. **Home** (15s): "CyberKavach: check, report, learn, in English and Hindi."
2. **Check** (60s): click **Fake KYC SMS** → point at the **100/100 High risk**, the highlighted words, and **"Real website: sbi-kyc-update.xyz"**. Then click **Normal message** → "No warning signs found, and notice we never say 'safe'."
3. **Hindi** (15s): click **हिंदी**, then the **Hindi SMS** example. It's detected too.
4. **Report** (40s): back on a risky result → **Report this as fraud** → show the pre-filled form → submit → show the **tracking ID**.
5. **Admin** (45s): log in → dashboard → open the new report → set **Under review**, add a note → save.
6. **Track** (20s): paste the ID → timeline + the note the admin just wrote.
7. **Learn** (40s): open **UPI & QR Code Fraud** → tap red flags in the fake SMS → take the quiz → **My progress**.

Tip: rehearse once in the same browser you'll present from.

---

## 7. Questions judges may ask (and answers)

**How does the checker work without AI?**
It runs 32 predefined rules in `rules.js`. Message rules use regular expressions to find patterns such as OTP requests, "enter PIN to receive money", threats, urgency, KYC, prizes, AnyDesk, digital arrest, and Hindi/Hinglish phrases. Link rules inspect the URL: IP address, `@` trick, shorteners, .xyz/.top endings, brand names on non-official domains (e.g. "sbi" not on sbi.co.in), digit swaps (amaz0n), punycode, .apk downloads. Each rule adds points; the total (max 100) gives Low/Medium/High.

**Can it say a link is safe?**
No, and that's deliberate. Zero findings shows "No warning signs found — this does NOT guarantee it is safe."

**Won't "do not share your OTP" in a real bank SMS be flagged?**
No. The OTP rule ignores matches right after "do not / never / मत". Real bank OTP messages score 0.

**Where is data stored?**
Cloud Firestore: `reports` (doc ID = tracking ID), `attempts` (quiz results), `meta/stats` (check counter). Without keys, the same code uses localStorage, so the demo never breaks.

**Is the admin login secure?**
It's a passcode for the demo. In production we'd use Firebase Authentication with an admin role and Firestore security rules so only reviewers can update reports and citizens can read only their own report by ID.

**How are screenshots stored?**
Compressed in the browser (max 900px JPEG) and stored with the report. In production we'd use Firebase Storage.

**What would you add next?**
Firebase Auth, SMS/email notifications on status change, more languages, rule weights tuned on real data, and a browser extension that checks links before opening them.

---

*CyberKavach is an awareness tool built for a hackathon. Its checks are rule-based and cannot guarantee whether content is safe. It is not an official government service. For real fraud, call 1930 or visit cybercrime.gov.in.*
