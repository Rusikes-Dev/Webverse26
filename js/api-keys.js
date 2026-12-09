// =========================================================
// Live link checks — API key
// ---------------------------------------------------------
// Google Safe Browsing (free, non-commercial use):
// Google Cloud console → APIs & Services → Library →
// "Safe Browsing API" → Enable → Credentials → Create API key.
// Restrict the key to:
//   • Websites:  https://YOUR-DOMAIN/*   (and http://localhost:*/* for testing)
//   • API:       Safe Browsing API only
// Once restricted, this key is safe to keep in a public repo.
//
// Leave the placeholder as it is to turn Safe Browsing off.
// The domain-age check (RDAP) needs no key and always runs.
// =========================================================

window.SAFE_BROWSING_API_KEY = "PASTE_YOUR_SAFE_BROWSING_KEY";
