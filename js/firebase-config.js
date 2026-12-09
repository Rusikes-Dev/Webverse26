/* =========================================================
   STEP 1 — Paste your Firebase web config below.
   (Firebase console → Project settings → Your apps → Web app → Config)

   These values are NOT secret. Every Firebase website sends them to
   visitors' browsers, so it is fine for them to be in a public repo.
   What protects your data is firestore.rules (see README, section 2).

   If you leave "PASTE_YOUR_API_KEY" as it is, the app still works
   in DEMO MODE: all data is saved in this browser only.
   ========================================================= */

window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDl4otrfFLNVO_jAIIlCqWNwGJ4tkpIo4w",
  authDomain: "vadapav-e1001.firebaseapp.com",
  projectId: "vadapav-e1001",
  storageBucket: "vadapav-e1001.firebasestorage.app",
  messagingSenderId: "793944332773",
  appId: "1:793944332773:web:97703b4ff4152f3a1d770c"
};

/* DEMO MODE ONLY — passcode for the Admin page when Firebase is NOT
   connected (data then never leaves the browser, so nothing is exposed).
   When Firebase IS connected this value is ignored: reviewers sign in
   with Firebase Authentication and firestore.rules decides access. */
window.ADMIN_PASSCODE = "Rushi@2007";
