# CyberKavach — Track 04: Cybersecurity & Digital Trust

A web app that helps people **check suspicious links and messages**, **report cyber fraud and track its status**, and **learn to spot scams** through lessons, a spot-the-red-flag game and quizzes. Works in **English and Hindi**.

Built with plain **HTML, CSS and JavaScript** + **Firebase Cloud Firestore** (database). No AI, no paid APIs.

---

## 1. Run it on your laptop (2 minutes)

1. Unzip the folder.
2. Double-click `index.html`. It opens in your browser and works straight away in **demo mode** (data is saved only in that browser, and 7 sample fraud reports are already loaded).

> Better option: install the **Live Server** extension in VS Code → right-click `index.html` → **Open with Live Server**.

Demo-mode admin passcode: **`admin@123`** (only used when Firebase is not connected — see section 2).

---

## 2. Connect the real database (Firebase) — 15 minutes

**A. Database**
1. Go to https://console.firebase.google.com → **Add project** → name it → Google Analytics **off** → **Create**.
2. **Build → Firestore Database → Create database** → location **asia-south1 (Mumbai)** → **Start in production mode** → **Create**.

**B. Web config**
3. **⚙ Project settings → Your apps → `</>` (Web)** → nickname → **Register app** (no Firebase Hosting).
4. Copy the six values into **`js/firebase-config.js`**. These values are not secret — every Firebase website sends them to the browser, so a public repo is fine.

**C. Security rules** (this is what actually protects the data)
5. **Firestore Database → Rules** → delete everything → paste the whole of **`firestore.rules`** from this repo → **Publish**.

**D. Reviewer accounts** (replaces the old passcode)
6. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.**
7. **Authentication → Users → Add user** → reviewer's email + a strong password → **Add user**. Copy the **User UID** shown in the list.
8. **Firestore Database → Data → + Start collection** → Collection ID **`admins`** → Document ID: **paste the UID** → add any field (e.g. `name` = `Asha`) → **Save**.
   Repeat 7–8 for each reviewer. To remove a reviewer, delete their `admins` document (and their user).
9. **Authentication → Settings → Authorized domains → Add domain** → your site's domain (e.g. `vadapav.onslate.in`).

**E. Check it**
10. Refresh your site. The strip under the header should say **"Connected to cloud database (Firebase)."**
11. **Admin** → sign in with the reviewer email → **Load sample data** (optional).

**Optional but recommended:** Google Cloud console → **APIs & Services → Credentials → Browser key → Application restrictions → Websites** → add `https://your-domain/*` and `http://localhost:*/*`. This stops other websites from using your key.

### What the rules allow

| | Anyone | Signed-in reviewer |
|---|---|---|
| Submit a report | ✓ (must start as "Submitted", no notes) | ✓ |
| Look up one report by tracking ID | ✓ | ✓ |
| See the list of all reports | ✗ | ✓ |
| Change status / add notes | ✗ | ✓ |
| Delete reports | ✗ | ✗ |
| Save a quiz score | ✓ (score 0 to total) | ✓ |
| Home-page counters | read, and +1 only | read and correct them |

A signed-in user who is **not** in `admins` is treated like anyone else. Anyone *can* create an account through the Firebase API, but that gives them nothing: only you can add documents to `admins`, from the console.

The home page reads its counts from `meta/stats` instead of listing reports (which are private). Opening the Admin dashboard re-counts and corrects these numbers.

**Demo mode** (no Firebase keys): everything stays in that one browser, and Admin uses the demo passcode in `js/firebase-config.js`. That passcode is ignored once Firebase is connected.

**If the banner turns red** ("Could not connect"): check the six config values, that Firestore was created (step 2), and that you have internet.

## 2b. Live link checks (optional, free)

When a message contains a link, the checker also looks it up online. **Only the links are sent — never the message text.**

| Check | What it tells you | Key needed? |
|---|---|---|
| **Google Safe Browsing** (v5 `urls:search`) | Is this link on Google's list of known phishing / malware sites? | Yes — free, non-commercial use |
| **Domain age** (RDAP via rdap.org) | When was this website registered? Scam sites are usually days old. | No |

Results feed into the risk score (listed by Google: +60; website under 7 / 30 / 90 days old: +30 / +20 / +10) and appear in a **Live link checks** box. If a service is slow or down, the box says "couldn't check" and the rule-based result still works.

**Get the Safe Browsing key** (use the same Google project as Firebase):
1. https://console.cloud.google.com → pick your project → **APIs & Services → Library** → search **Safe Browsing API** → **Enable**.
2. **APIs & Services → Credentials → + Create credentials → API key**.
3. Open the new key → **Application restrictions: Websites** → add `https://your-domain/*` and `http://localhost:*/*` → **API restrictions: Restrict key → Safe Browsing API** → **Save**.
4. Paste it into **`js/api-keys.js`**. Leave the placeholder to switch Safe Browsing off (domain age still runs).

**After uploading new files**, change the `?v=` number on the script and stylesheet links in `index.html` so browsers fetch the new versions.

## 2c. Phase 2 — False positives, manual review and the Digital Defence Protocol

**The problem:** the checker uses fixed rules, so a genuine message can be flagged. The real Income Tax PAN–Aadhaar reminder (with an official `incometax.gov.in` link) scores **Medium 35** because it says "account will be blocked".

**How CyberKavach handles it**

| Requirement | Where |
|---|---|
| User requests a review of the result | Checker result → **Request a review** (`#/review`), or **Track** page → "Disagree with the automated result?" (once per report) |
| Reviewer classifies as suspicious / legitimate / inconclusive with a reason | Admin → open a report → **Manual classification** (reason is required) |
| Status updates | Legitimate → **Cleared**, Inconclusive → **Under review** (stays unresolved), Suspicious → **In progress** / **Resolved**. Pre-selected, the reviewer can change it. |
| Automated vs manual clearly distinguished | Every report shows two boxes side by side: **Automated result** (dashed, machine icon, locked) and **Manual review** (solid, person icon) |
| Original automated result retained | Saved as a snapshot when the report is filed. `firestore.rules` rejects any change to it — even by reviewers. |
| J.A.R.V.I.S. vs U.L.T.R.O.N. | Admin → **Open Defence Protocol** (`#/admin/defence`) |

**Defence Protocol:** J.A.R.V.I.S. = reviewed and cleared (manual verdict: legitimate). U.L.T.R.O.N. = awaiting review, inconclusive, or confirmed suspicious. **Threat level** = open U.L.T.R.O.N. cases ÷ all cases × 100 (Low < 25, Guarded 25–49, High 50–74, Critical ≥ 75); the formula is shown on screen. **Automated vs manual** shows false positives caught, cases confirmed, cases the rules missed, inconclusive cases, an agreement rate and a full comparison table.

**60-second demo (sample data)**
1. Admin → sign in → **Load sample data** → **Open Defence Protocol**. Threat level: **High 55**. `CK-ITD5PN` is in U.L.T.R.O.N. → *Awaiting review* (automated: Medium 35).
2. Open `CK-ITD5PN` → choose **Legitimate** (status switches to *Cleared*) → write a reason → **Save update**.
3. The page shows: automated result still **Medium 35/100**, manual review **Legitimate**, and a **False positive** note.
4. **Open Defence Protocol**: `CK-ITD5PN` is now in **J.A.R.V.I.S.** with a *Just moved* tag; threat level drops to **Guarded 45**; false positives caught goes from 1 to 2.
5. Optional: open `CK-9TF1ZK`, mark **Inconclusive** → it stays in U.L.T.R.O.N. under *Inconclusive — kept unresolved*.

Sample automated results are produced by the real rule engine at load time, not typed in.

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
├── firestore.rules         ← database security rules — paste into Firebase
├── css/style.css           ← the whole design system (tokens at the top)
├── fonts/                  ← Anek (Ek Type), self-hosted · SIL Open Font License
└── js/
    ├── firebase-config.js  ← YOUR Firebase keys (+ demo-mode passcode)
    ├── i18n.js             ← all English/Hindi interface text
    ├── content.js          ← 6 lessons, quizzes, sample scam messages
    ├── rules.js            ← the checker's rule engine (32 rules)
    ├── db.js               ← database: Firebase OR browser storage
    ├── api-keys.js         ← Google Safe Browsing key (optional)
    ├── intel.js            ← live link checks: Safe Browsing + domain age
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
| Dashboard, authorised users update status + progress notes | **Admin** page (Firebase Authentication reviewer sign-in): stats, chart by type, filters, search, CSV export; open a report → change status + add note |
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
5. **Admin** (45s): sign in with the reviewer account → dashboard → open the new report → set **Under review**, add a note → save.
6. **Track** (20s): paste the ID → timeline + the note the admin just wrote.
7. **Learn** (40s): open **UPI & QR Code Fraud** → tap red flags in the fake SMS → take the quiz → **My progress**.

Tip: rehearse once in the same browser you'll present from.

---

## 7. Questions judges may ask (and answers)

**How does the checker work without AI?**
It runs 32 predefined rules in `rules.js`. Message rules use regular expressions to find patterns such as OTP requests, "enter PIN to receive money", threats, urgency, KYC, prizes, AnyDesk, digital arrest, and Hindi/Hinglish phrases. Link rules inspect the URL: IP address, `@` trick, shorteners, .xyz/.top endings, brand names on non-official domains (e.g. "sbi" not on sbi.co.in), digit swaps (amaz0n), punycode, .apk downloads. Each rule adds points; the total (max 100) gives Low/Medium/High.

**Does it use any outside services?**
Only for links: Google Safe Browsing (is the link on Google's danger list?) and RDAP domain records (how old is the website?). The message text never leaves the browser. Both are optional and fail safely.

**Can it say a link is safe?**
No, and that's deliberate. Zero findings shows "No warning signs found — this does NOT guarantee it is safe."

**Won't "do not share your OTP" in a real bank SMS be flagged?**
No. The OTP rule ignores matches right after "do not / never / मत". Real bank OTP messages score 0.

**Where is data stored?**
Cloud Firestore: `reports` (doc ID = tracking ID), `attempts` (quiz results), `meta/stats` (public counters), `admins` (reviewer allow-list, keyed by Auth UID). Without keys, the same code uses localStorage, so the demo never breaks.

**Is the admin login secure?**
Yes. Reviewers sign in with Firebase Authentication, and Firestore security rules (`firestore.rules`) only let accounts listed in the `admins` collection list or update reports. The rules run on Google's servers, so they can't be bypassed from the browser. Citizens can submit reports and look up their own report by tracking ID without an account.

**How are screenshots stored?**
Compressed in the browser (max 900px JPEG) and stored with the report. In production we'd use Firebase Storage.

**What would you add next?**
SMS/email notifications on status change, more languages, rule weights tuned on real data, and a browser extension that checks links before opening them.

---

*CyberKavach is an awareness tool built for a hackathon. Its checks are rule-based and cannot guarantee whether content is safe. It is not an official government service. For real fraud, call 1930 or visit cybercrime.gov.in.*
