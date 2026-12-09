/* =========================================================
   CyberKavach — Icon set
   One consistent line-icon family (24px grid, 1.75 stroke).
   icon('name') returns inline SVG markup; decorative by default.
   ========================================================= */

const ICON_PATHS = {
  // interface
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrowLeft: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  download: '<path d="M12 4v11m-5-5 5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V5m-5 5 5-5 5 5M4 20h16"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.7-4.3L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.7 4.3l1.3-1.8M20 20v-4.5h-4.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  alert: '<path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17.5v.5"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.6A3.8 3.8 0 0 1 17.2 18.5Z"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5.5-5 4 3.5 2.5-2 4 3.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8.5 20.5h7l-.5-3.5h-6Z"/>',
  flag: '<path d="M5 21V4M5 4.5h11l-2 4 2 4H5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx=".5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  userCheck: '<circle cx="10" cy="8" r="4"/><path d="M3 20.5c1-3.8 3.7-5.7 7-5.7 1.4 0 2.6.3 3.7.9M15.5 18.5l2 2 4-4.5"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',

  // navigation
  home: '<path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4v-9.5Z"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  report: '<path d="M6 3.5h8.5L19 8v12.5H6Z"/><path d="M14 3.5V8.5h5M9.5 13h6M9.5 16.5h4"/>',
  track: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  learn: '<path d="M3 8.5 12 4l9 4.5-9 4.5-9-4.5Z"/><path d="M7 10.5V16c1.5 1.5 3 2.2 5 2.2s3.5-.7 5-2.2v-5.5M21 8.5v6"/>',
  admin: '<path d="M12 3.5 5 6.2v5.3c0 4.4 2.9 7.8 7 9 4.1-1.2 7-4.6 7-9V6.2Z"/><circle cx="12" cy="10.5" r="2.3"/><path d="M8.5 16.5c.8-1.7 2-2.5 3.5-2.5s2.7.8 3.5 2.5"/>',

  // scam types (lessons + report categories)
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM18.5 18.5H20V20M14 20h2M20 14v2"/>',
  bank: '<path d="M3.5 9 12 4l8.5 5M5 9.5h14M6.5 10v7M10 10v7M14 10v7M17.5 10v7M4 20h16"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
  otp: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M9.5 9.5h.01M12 9.5h.01M14.5 9.5h.01M10 18h4"/>',
  job: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3.5 12.5h17M11 12.5v2h2v-2"/>',
  arrest: '<path d="M12 3 5 5.5v6c0 4.3 2.9 7.8 7 9.5 4.1-1.7 7-5.2 7-9.5v-6Z"/><path d="m12 8.5 1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3Z"/>',
  shopping: '<path d="M5 8h14l-1.2 12.5H6.2Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  social: '<circle cx="12" cy="12" r="4"/><path d="M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1"/>',
  other: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>'
};

// lesson id / report category -> icon name
const SCAM_ICON = {
  upi: 'qr', kyc: 'bank', banking: 'bank', links: 'link', phishing: 'link', otp: 'otp',
  job: 'job', arrest: 'arrest', impersonation: 'arrest', shopping: 'shopping', social: 'social', other: 'other'
};

function icon(name, cls = '') {
  const p = ICON_PATHS[name] || ICON_PATHS.other;
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
}

/* Brand mark: a shield crossed by a highlighter stroke —
   "we mark what's wrong so you stay protected". */
function brandMark(size = 32) {
  return `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <path d="M20 2.5 5 8v10.4C5 27.6 11.2 34.8 20 37.5c8.8-2.7 15-9.9 15-19.1V8Z" fill="var(--kavach)" />
    <rect x="3" y="16" width="34" height="7.5" rx="2" transform="rotate(-8 20 20)" fill="var(--marigold)"/>
    <path d="m14.5 26.5 3.6 3.4 7.4-8" fill="none" stroke="var(--paper)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

/* Guilloché rosette — the fine-line security pattern printed on
   banknotes, cheques and stamp paper. Generated, not an image. */
const _guillocheCache = {};
function guilloche({ rings = 14, lobes = 18, color = 'currentColor', opacity = 0.2 } = {}) {
  const key = [rings, lobes, color, opacity].join('|');
  if (_guillocheCache[key]) return _guillocheCache[key];
  const size = 600, c = size / 2, R = 210, r = R / (lobes + 1), k = lobes; // (R - r) / r
  let paths = '';
  for (let j = 0; j < rings; j++) {
    const d = 38 + j * 4.2;
    const rot = (j * (2 * Math.PI / lobes)) / rings;
    const steps = 760;
    let p = '';
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 2 * Math.PI;
      const x0 = (R - r) * Math.cos(t) + d * Math.cos(k * t);
      const y0 = (R - r) * Math.sin(t) - d * Math.sin(k * t);
      const x = c + x0 * Math.cos(rot) - y0 * Math.sin(rot);
      const y = c + x0 * Math.sin(rot) + y0 * Math.cos(rot);
      p += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    paths += `<path d="${p}"/>`;
  }
  return (_guillocheCache[key] = `<svg class="guilloche" viewBox="0 0 ${size} ${size}" aria-hidden="true" focusable="false"><g fill="none" stroke="${color}" stroke-width=".7" opacity="${opacity}">${paths}</g></svg>`);
}
