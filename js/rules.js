/* =========================================================
   CyberKavach — Suspicious Content Checker (rule engine)
   ---------------------------------------------------------
   100% predefined JavaScript rules. No AI, no external API.
   Each rule has: id, weight (points added to risk score),
   module (which learning lesson explains it), title, explain.
   ========================================================= */

const Checker = (() => {

  /* ---------- Reference lists ---------- */
  const SHORTENERS = ['bit.ly','bitly.com','tinyurl.com','t.co','goo.gl','cutt.ly','is.gd','rb.gy',
    'shorturl.at','tiny.cc','ow.ly','rebrand.ly','t.ly','s.id','v.gd','short.gy'];

  const BAD_TLDS = ['xyz','top','club','online','site','info','live','icu','buzz','tk','ml','ga','cf','gq',
    'work','click','link','rest','shop','loan','win','bid','monster','cyou','sbs','cfd','fun','vip','zip'];

  const FREE_MAIL = ['gmail.com','yahoo.com','yahoo.in','outlook.com','hotmail.com','rediffmail.com',
    'proton.me','protonmail.com','ymail.com','aol.com'];

  // brand keyword -> official domains
  const BRANDS = {
    sbi: ['sbi.co.in','onlinesbi.sbi','sbi.bank.in','onlinesbi.com','sbi'],
    hdfc: ['hdfcbank.com','hdfc.bank.in','hdfc.com'],
    icici: ['icicibank.com','icici.bank.in'],
    axisbank: ['axisbank.com','axis.bank.in'],
    kotak: ['kotak.com','kotak.bank.in'],
    paytm: ['paytm.com','paytm.in','paytmbank.com'],
    phonepe: ['phonepe.com'],
    amazon: ['amazon.in','amazon.com'],
    flipkart: ['flipkart.com'],
    paypal: ['paypal.com'],
    netflix: ['netflix.com'],
    irctc: ['irctc.co.in'],
    npci: ['npci.org.in'],
    aadhaar: ['uidai.gov.in'],
    uidai: ['uidai.gov.in'],
    incometax: ['incometax.gov.in'],
    epfo: ['epfindia.gov.in'],
    whatsapp: ['whatsapp.com','wa.me'],
    indiapost: ['indiapost.gov.in']
  };

  const SECOND_LEVEL = ['co','gov','org','net','ac','edu','nic','bank','res','firm','gen','ind','mil'];

  /* ---------- Small helpers ---------- */
  const T = (en, hi) => ({ en, hi });

  function mainDomain(host) {
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return host;
    const p = host.split('.');
    if (p.length >= 3 && SECOND_LEVEL.includes(p[p.length - 2]) && p[p.length - 1].length === 2) {
      return p.slice(-3).join('.');
    }
    return p.slice(-2).join('.');
  }

  function isOfficial(host, domains) {
    return domains.some(d => host === d || host.endsWith('.' + d));
  }

  // undo common "digit-for-letter" tricks: amaz0n -> amazon, paypa1 -> paypal
  function normalise(s) {
    return s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e')
            .replace(/5/g, 's').replace(/4/g, 'a').replace(/7/g, 't').replace(/rn/g, 'm');
  }

  /* =========================================================
     URL RULES
     ========================================================= */
  const URL_TEXT = {
    url_ip: [25, T('Uses a number (IP address) instead of a website name',
                   'वेबसाइट के नाम की जगह नंबर (IP एड्रेस) का इस्तेमाल'),
                 T('Real websites use names like mybank.com. A bare number like 103.21.4.9 often hides who runs the site.',
                   'असली वेबसाइटें mybank.com जैसे नाम इस्तेमाल करती हैं। 103.21.4.9 जैसा सिर्फ़ नंबर अक्सर यह छुपाता है कि साइट कौन चला रहा है।')],
    url_http: [10, T('Not secure (no HTTPS)', 'सुरक्षित नहीं (HTTPS नहीं है)'),
                 T('The link starts with http:// so anything you type is not encrypted. Note: HTTPS alone does NOT prove a site is genuine.',
                   'लिंक http:// से शुरू होता है, इसलिए आप जो भी टाइप करेंगे वह एन्क्रिप्ट नहीं होगा। ध्यान दें: सिर्फ़ HTTPS होने से साइट असली साबित नहीं होती।')],
    url_at: [25, T("Contains '@' to hide the real address", "असली पता छुपाने के लिए '@' का इस्तेमाल"),
                 T("Browsers ignore everything before '@' in a link. 'mybank.com@evil.xyz' actually opens evil.xyz.",
                   "ब्राउज़र लिंक में '@' से पहले का हिस्सा नज़रअंदाज़ कर देता है। 'mybank.com@evil.xyz' असल में evil.xyz खोलता है।")],
    url_short: [15, T('Shortened link hides the real destination', 'छोटा किया गया लिंक असली पता छुपाता है'),
                 T('Services like bit.ly hide where the link really goes. Be extra careful with short links in unexpected messages.',
                   'bit.ly जैसी सेवाएँ यह छुपा देती हैं कि लिंक असल में कहाँ जाता है। अनजान मैसेज में छोटे लिंक से ख़ास सावधान रहें।')],
    url_tld: [15, T('Unusual website ending', 'असामान्य वेबसाइट एंडिंग'),
                 T('Endings like .xyz, .top or .click are cheap and widely abused by scam sites. Banks and big companies rarely use them.',
                   '.xyz, .top या .click जैसी एंडिंग सस्ती होती हैं और ठगी वाली साइटें इनका ख़ूब इस्तेमाल करती हैं। बैंक और बड़ी कंपनियाँ इन्हें शायद ही इस्तेमाल करती हैं।')],
    url_brand: [30, T("Uses a brand's name but is not its official website", 'किसी ब्रांड का नाम, पर उसकी आधिकारिक वेबसाइट नहीं'),
                 T('The address mentions a well-known brand, but the website actually belongs to a different domain. This is a classic look-alike trick.',
                   'पते में किसी जाने-माने ब्रांड का नाम है, लेकिन वेबसाइट असल में किसी दूसरे डोमेन की है। यह नकल करने की पुरानी चाल है।')],
    url_swap: [15, T('Numbers used in place of letters', 'अक्षरों की जगह अंकों का इस्तेमाल'),
                 T("Tricks like 'amaz0n' (zero) or 'paypa1' (one) are designed to look like the real brand at a quick glance.",
                   "'amaz0n' (शून्य) या 'paypa1' (एक) जैसी चालें इसलिए होती हैं ताकि जल्दी देखने पर नाम असली लगे।")],
    url_sub: [10, T('Too many parts in the website address', 'वेबसाइट पते में बहुत सारे हिस्से'),
                 T('Long chains like secure.login.mybank.verify.xyz are used to push the real domain out of view.',
                   'secure.login.mybank.verify.xyz जैसी लंबी कड़ियाँ असली डोमेन को नज़र से छुपाने के लिए होती हैं।')],
    url_hyphen: [10, T('Many hyphens in the domain', 'डोमेन में कई हाइफ़न (-)'),
                 T("Names like 'sbi-kyc-update-now' stuff in convincing words. Official sites rarely look like this.",
                   "'sbi-kyc-update-now' जैसे नामों में भरोसेमंद शब्द ठूँसे जाते हैं। आधिकारिक साइटें ऐसी कम ही दिखती हैं।")],
    url_puny: [25, T('Uses look-alike international characters', 'हूबहू दिखने वाले विदेशी अक्षर'),
                 T("'xn--' means the address contains special characters that can look identical to normal letters (e.g. Cyrillic 'а').",
                   "'xn--' का मतलब है पते में ऐसे ख़ास अक्षर हैं जो सामान्य अक्षरों जैसे ही दिख सकते हैं।")],
    url_words: [10, T('Bait words in the link', 'लिंक में लालच/डर वाले शब्द'),
                 T('Words like login, verify, kyc, reward or claim are added to make a fake link look official.',
                   'login, verify, kyc, reward या claim जैसे शब्द नकली लिंक को आधिकारिक दिखाने के लिए जोड़े जाते हैं।')],
    url_long: [5, T('Very long link', 'बहुत लंबा लिंक'),
                 T('Extremely long links can hide the real website in the middle of a lot of text.',
                   'बहुत लंबे लिंक में असली वेबसाइट ढेर सारे अक्षरों के बीच छुप सकती है।')],
    url_port: [10, T('Unusual port number', 'असामान्य पोर्ट नंबर'),
                 T('A number after a colon (like :8080) is unusual for normal websites.',
                   'कोलन के बाद नंबर (जैसे :8080) सामान्य वेबसाइटों में असामान्य है।')],
    url_file: [30, T('Link downloads an app or program file', 'लिंक कोई ऐप या प्रोग्राम फ़ाइल डाउनलोड करता है'),
                 T('.apk or .exe files from links can take over your phone or computer and read your OTPs. Install apps only from the official app store.',
                   'लिंक से आई .apk या .exe फ़ाइलें आपके फ़ोन या कंप्यूटर पर कब्ज़ा कर सकती हैं और OTP पढ़ सकती हैं। ऐप सिर्फ़ आधिकारिक ऐप स्टोर से इंस्टॉल करें।')]
  };

  function urlFinding(id, detail) {
    const [weight, title, explain] = URL_TEXT[id];
    return { id, weight, title, explain, detail, module: id === 'url_file' ? 'otp' : 'links' };
  }

  function analyzeUrl(raw) {
    const original = raw.trim().replace(/[.,!?;:)\]]+$/, '');
    let s = original;
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s);
    if (!hasScheme) s = 'http://' + s;
    let u;
    try { u = new URL(s); } catch (e) { return { ok: false, url: original, findings: [] }; }

    const host = u.hostname.toLowerCase();
    const f = [];

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) f.push(urlFinding('url_ip', host));
    if (hasScheme && u.protocol === 'http:') f.push(urlFinding('url_http'));
    if (u.username || u.password || /^[^/]*@/.test(original.replace(/^[a-z]+:\/\//i, ''))) f.push(urlFinding('url_at'));
    if (SHORTENERS.some(d => host === d || host.endsWith('.' + d))) f.push(urlFinding('url_short', host));

    const tld = host.split('.').pop();
    if (BAD_TLDS.includes(tld)) f.push(urlFinding('url_tld', '.' + tld));

    // brand look-alike
    const norm = normalise(host);
    for (const [brand, domains] of Object.entries(BRANDS)) {
      if (norm.includes(brand) && !isOfficial(host, domains)) {
        f.push(urlFinding('url_brand', `"${brand}" → ${mainDomain(host)}`));
        if (!host.includes(brand)) f.push(urlFinding('url_swap', host));
        break;
      }
    }

    if (host.split('.').length > 4) f.push(urlFinding('url_sub', host));
    if ((mainDomain(host).match(/-/g) || []).length >= 2) f.push(urlFinding('url_hyphen', mainDomain(host)));
    if (host.includes('xn--')) f.push(urlFinding('url_puny', host));

    const words = (host + u.pathname + u.search).toLowerCase()
      .match(/login|signin|verify|kyc|update|secure|account|bonus|reward|free|claim|wallet|refund|gift|prize|unlock/g);
    if (words) f.push(urlFinding('url_words', [...new Set(words)].join(', ')));

    if (original.length > 100) f.push(urlFinding('url_long'));
    if (u.port && !['80', '443'].includes(u.port)) f.push(urlFinding('url_port', ':' + u.port));
    if (/\.(apk|exe|scr|bat|msi|jar)(\?|$)/i.test(u.pathname)) f.push(urlFinding('url_file', u.pathname.split('/').pop()));

    return { ok: true, url: original, host, domain: mainDomain(host), findings: f };
  }

  /* =========================================================
     MESSAGE RULES (SMS / WhatsApp / Email text)
     skipIf: if the text around a match looks like a safety
     warning (e.g. "do not share OTP"), ignore that match.
     ========================================================= */
  const NEGATION = /(do not|don't|dont|never|mat|kabhi na|कभी न|मत)\s*$/i;

  const MSG_RULES = [
    { id: 'otp', weight: 30, module: 'otp',
      title: T('Asks for OTP, PIN or password', 'OTP, PIN या पासवर्ड माँगा गया'),
      explain: T('Banks, UPI apps and government offices NEVER ask for your OTP, PIN, CVV or password. Anyone who asks is trying to get into your account.',
                 'बैंक, UPI ऐप या सरकारी दफ़्तर कभी भी आपका OTP, PIN, CVV या पासवर्ड नहीं माँगते। जो माँगे, वह आपके खाते तक पहुँचना चाहता है।'),
      patterns: [
        /\b(share|send|tell|give|enter|provide|forward|confirm|read out|batao|bhejo|bata do)\b[^.\n]{0,30}?\b(otp|o\.t\.p|cvv|m-?pin|upi pin|atm pin|pin|password|passcode)\b/gi,
        /\b(otp|cvv|pin|password)\b[^.\n]{0,25}?\b(share|send|tell|batao|bhejo|bata do)\b/gi,
        /(ओटीपी|OTP|पिन|पासवर्ड)[^।\n]{0,20}(बताएं|बताइए|भेजें|शेयर करें|बताओ|दें)/g
      ], negate: true },

    { id: 'upi_receive', weight: 35, module: 'upi',
      title: T('Asks for PIN or QR scan to RECEIVE money', 'पैसे पाने के लिए PIN या QR स्कैन करने को कहा'),
      explain: T('You never need to enter a UPI PIN or scan a QR code to receive money. Doing so SENDS money from your account.',
                 'पैसे पाने के लिए कभी भी UPI PIN डालने या QR कोड स्कैन करने की ज़रूरत नहीं होती। ऐसा करने से पैसे आपके खाते से चले जाते हैं।'),
      patterns: [
        /\b(enter|use|type|put)\s+(your\s+)?(upi\s+)?(pin|mpin)\s+(to|and)\s+(receive|get|claim|accept|credit)\b/gi,
        /\bscan\b[^.\n]{0,40}?\b(to|and)\s+(receive|get|claim|accept)\b/gi,
        /\bcollect request\b/gi,
        /(पैसे|रुपये)\s*(पाने|लेने)[^।\n]{0,30}(पिन|स्कैन)/g,
        /\bpaise\s*(lene|paane)\b[^.\n]{0,30}\b(pin|scan)\b/gi
      ] },

    { id: 'threat', weight: 20, module: 'kyc',
      title: T('Threatens to block, suspend or take action', 'खाता बंद करने या कार्रवाई की धमकी'),
      explain: T('Scammers create fear so you act without thinking. Real organisations give proper notice through official channels.',
                 'ठग डर पैदा करते हैं ताकि आप बिना सोचे कदम उठाएँ। असली संस्थाएँ आधिकारिक माध्यम से ठीक से सूचना देती हैं।'),
      patterns: [
        /\b(will be\s+)?(blocked|suspended|deactivated|terminated|frozen|freezed|closed permanently)\b/gi,
        /\b(legal action|arrest warrant|penalty|fir (will be|has been) (filed|registered)|police complaint)\b/gi,
        /\bband ho (jayega|jaega|jaayega)\b/gi,
        /(बंद|ब्लॉक) (हो|कर दिया) (जाएगा|जायेगा)/g, /गिरफ्तार|कानूनी कार्रवाई/g
      ] },

    { id: 'urgency', weight: 15, module: 'links',
      title: T('Creates false urgency', 'झूठी जल्दबाज़ी'),
      explain: T("Phrases like 'immediately' or 'within 24 hours' rush you so you don't stop to check.",
                 "'तुरंत' या '24 घंटे के अंदर' जैसे शब्द आपको जल्दबाज़ी में डालते हैं ताकि आप जाँच न करें।"),
      patterns: [
        /\b(urgent(ly)?|immediately|right now|within \d+\s?(hours?|hrs?|minutes?|mins?)|today only|last chance|act now|expir(e|es|ed|ing)|asap|final (notice|warning|reminder)|hurry|tonight|limited time|only today|valid (for|till) \d+\s?(minutes?|mins?|hours?))\b/gi,
        /\b(turant|jaldi|abhi ke abhi)\b/gi,
        /तुरंत|जल्दी|आज ही|अंतिम मौका/g
      ] },

    { id: 'kyc', weight: 20, module: 'kyc',
      title: T('Asks you to update KYC or verify your account', 'KYC अपडेट या खाता वेरिफ़ाई करने को कहा'),
      explain: T("KYC, PAN or Aadhaar updates are never done through links in SMS or WhatsApp. Use your bank's official app or visit the branch.",
                 'KYC, PAN या आधार अपडेट कभी भी SMS या WhatsApp के लिंक से नहीं होते। बैंक का आधिकारिक ऐप इस्तेमाल करें या शाखा जाएँ।'),
      patterns: [
        /\b(re-?kyc|e-?kyc|kyc)\b/gi,
        /\b(pan|aadhaa?r)\b[^.\n]{0,20}?\b(update|link|verify|verification|expired?)\b/gi,
        /\bverify your (account|identity|details)\b/gi,
        /केवाईसी/g
      ] },

    { id: 'prize', weight: 15, module: 'job',
      title: T('Promises a prize, lottery or reward', 'इनाम, लॉटरी या रिवॉर्ड का लालच'),
      explain: T("Unexpected prizes and cashback are classic bait. You can't win a contest you never entered.",
                 'अचानक मिला इनाम या कैशबैक सबसे पुराना चारा है। जिस प्रतियोगिता में आपने भाग नहीं लिया, उसे आप जीत नहीं सकते।'),
      patterns: [
        /\b(congratulations|congrats|you(\s+have|'ve)?\s+won|winner|lottery|lucky draw|jackpot|prize|free gift|gift card|reward points?|bumper offer)\b/gi,
        /\bcash ?back\b/gi, /\b(inaam|lottery lagi)\b/gi,
        /इनाम|लॉटरी|बधाई हो/g
      ] },

    { id: 'job', weight: 20, module: 'job',
      title: T('Easy-money job or investment offer', 'आसान कमाई वाली नौकरी या निवेश का ऑफ़र'),
      explain: T("High pay for simple tasks, 'part-time jobs' and guaranteed returns are common traps that end in fees you never get back.",
                 "आसान काम के बदले ज़्यादा पैसे, 'पार्ट-टाइम जॉब' और पक्का मुनाफ़ा — ये आम जाल हैं जिनमें आख़िर में फ़ीस भरवाई जाती है जो वापस नहीं मिलती।"),
      patterns: [
        /\b(work from home|part[- ]?time (job|work)|daily (income|earning|payout|payment)|simple tasks?|liking (youtube )?videos|like (youtube )?videos|rate (hotels|products)|telegram (task|group|job)|double your money|guaranteed (returns?|profit)|investment plan|high returns?)\b/gi,
        /\bearn\s+(up to\s+)?(rs\.?|₹|inr)\s?[\d,]+/gi,
        /घर बैठे|रोज़ कमाएं|पार्ट टाइम/g
      ] },

    { id: 'fee', weight: 20, module: 'job',
      title: T('Asks you to pay a fee or send money', 'फ़ीस भरने या पैसे भेजने को कहा'),
      explain: T("Paying a 'registration', 'processing' or 'tax' fee to receive a job, prize or refund is a big red flag.",
                 "नौकरी, इनाम या रिफ़ंड पाने के लिए 'रजिस्ट्रेशन', 'प्रोसेसिंग' या 'टैक्स' फ़ीस भरना बड़ा ख़तरे का संकेत है।"),
      patterns: [
        /\b(registration|processing|verification|security|refundable|joining|delivery|redelivery|clearance|customs) (fee|charges?|deposit|amount)\b/gi,
        /\b(pay|send|transfer|deposit)\b[^.\n]{0,25}?(rs\.?|₹|inr)\s?[\d,]+/gi
      ] },

    { id: 'remote', weight: 30, module: 'otp',
      title: T('Asks you to install a screen-sharing app or APK', 'स्क्रीन-शेयरिंग ऐप या APK इंस्टॉल करने को कहा'),
      explain: T('Apps like AnyDesk or TeamViewer, or unknown .apk files, let scammers see your screen, read OTPs and control your phone.',
                 'AnyDesk, TeamViewer जैसे ऐप या अनजान .apk फ़ाइलें ठगों को आपकी स्क्रीन देखने, OTP पढ़ने और फ़ोन चलाने देती हैं।'),
      patterns: [
        /\b(any ?desk|team ?viewer|quick ?support|rust ?desk|airdroid|screen ?shar(e|ing)|remote access)\b/gi,
        /\b[\w-]+\.apk\b/gi
      ] },

    { id: 'arrest', weight: 25, module: 'arrest',
      title: T("Claims police, CBI, customs or 'digital arrest'", "पुलिस, CBI, कस्टम या 'डिजिटल अरेस्ट' का दावा"),
      explain: T("Officials never arrest anyone over a video call or ask for money to 'clear your name'. 'Digital arrest' is a scam tactic.",
                 "अधिकारी कभी वीडियो कॉल पर गिरफ़्तारी नहीं करते और 'नाम साफ़ करने' के लिए पैसे नहीं माँगते। 'डिजिटल अरेस्ट' ठगी की चाल है।"),
      patterns: [
        /\b(digital arrest|cbi|customs (department|officer)|narcotics|ncb|drugs? (found|parcel)|money laundering|cyber ?(cell|crime) (officer|department|branch)|trai|ed officer|income tax (officer|raid))\b/gi,
        /\bparcel\b[^.\n]{0,40}?\b(seized|held|illegal)\b/gi,
        /डिजिटल अरेस्ट|सीबीआई|कस्टम/g
      ] },

    { id: 'utility', weight: 20, module: 'kyc',
      title: T('Electricity or utility disconnection threat', 'बिजली या अन्य सेवा काटने की धमकी'),
      explain: T("Fake 'bill pending' messages ask you to call a number or install an app. Pay bills only through official apps or websites.",
                 "नकली 'बिल बाकी है' मैसेज आपको किसी नंबर पर कॉल करने या ऐप इंस्टॉल करने को कहते हैं। बिल सिर्फ़ आधिकारिक ऐप या वेबसाइट से भरें।"),
      patterns: [
        /\b(electricity|power|bijli|light)\b[^.\n]{0,60}?\b(disconnect(ed|ion)?|cut|kat)\b/gi,
        /\bdisconnect(ed|ion)?\b[^.\n]{0,40}?\b(electricity|power)\b/gi,
        /बिजली[^।\n]{0,40}(कट|काट)/g
      ] },

    { id: 'secrecy', weight: 20, module: 'arrest',
      title: T('Asks you to keep it secret or stay on the call', 'बात छुपाने या कॉल पर बने रहने को कहा'),
      explain: T('Being told not to tell family, or not to disconnect, is a tactic to isolate you so nobody can stop the scam.',
                 'परिवार को न बताने या कॉल न काटने को कहना आपको अकेला करने की चाल है, ताकि कोई ठगी रोक न सके।'),
      patterns: [
        /\b(do not|don't|dont)\s+(tell|inform|share this with)\s+(anyone|your family|family|others|anybody)\b/gi,
        /\b(do not|don't|dont)\s+(disconnect|cut|end)\s+(the |this )?call\b/gi,
        /किसी को (मत|न) बताएं/g
      ] },

    { id: 'callnum', weight: 10, module: 'otp',
      title: T('Pushes you to call or message an unknown number', 'अनजान नंबर पर कॉल या मैसेज करने को कहा'),
      explain: T("Scammers push you to their own phone or WhatsApp number. Use only the official number from the company's website or app.",
                 'ठग आपको अपने फ़ोन या WhatsApp नंबर पर बुलाते हैं। सिर्फ़ कंपनी की वेबसाइट या ऐप पर दिया आधिकारिक नंबर इस्तेमाल करें।'),
      patterns: [
        /\b(call|contact|whatsapp|sms|message|ping|dial)\b[^\n]{0,30}?(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/gi,
        /\bwa\.me\/\d+/gi
      ] },

    { id: 'greeting', weight: 5, module: 'kyc',
      title: T('Generic greeting', 'सामान्य संबोधन'),
      explain: T("'Dear Customer' instead of your name suggests a mass message, not your real bank.",
                 "आपके नाम की जगह 'प्रिय ग्राहक' लिखा होना बताता है कि यह थोक में भेजा गया मैसेज है।"),
      patterns: [ /\bdear (customer|user|sir\/madam|account ?holder|valued customer|member|client)\b/gi, /प्रिय ग्राहक/g ] }
  ];

  const LINK_RULE = { id: 'link', weight: 10, module: 'links',
    title: T('Contains a link', 'लिंक मौजूद है'),
    explain: T('Links in unexpected messages are the most common way to reach fake websites. See the link analysis below.',
               'अनजान मैसेज में लिंक नकली वेबसाइट तक पहुँचाने का सबसे आम तरीका है। नीचे लिंक की जाँच देखें।') };

  const SHOUT_RULE = { id: 'shout', weight: 5, module: 'links',
    title: T('Excessive CAPITALS or exclamation marks!!!', 'बहुत ज़्यादा बड़े अक्षर या विस्मयादिबोधक चिह्न!!!'),
    explain: T('Shouting style is used to create panic or excitement.', 'चिल्लाने वाला अंदाज़ घबराहट या उत्साह पैदा करने के लिए होता है।') };

  const EMAIL_BRAND = { id: 'email_brand', weight: 25, module: 'links',
    title: T("Sender's email doesn't match the company", 'भेजने वाले का ईमेल कंपनी से मेल नहीं खाता'),
    explain: T("The email address uses a domain that isn't the company's official one.",
               'ईमेल पता ऐसे डोमेन का है जो कंपनी का आधिकारिक डोमेन नहीं है।') };

  const EMAIL_FREE = { id: 'email_free', weight: 20, module: 'links',
    title: T('Company message sent from a free email account', 'कंपनी का मैसेज मुफ़्त ईमेल अकाउंट से'),
    explain: T("Banks and companies don't send official notices from Gmail, Yahoo or similar free accounts.",
               'बैंक और कंपनियाँ Gmail, Yahoo जैसे मुफ़्त अकाउंट से आधिकारिक सूचना नहीं भेजतीं।') };

  const URL_IN_TEXT = /((?:https?:\/\/|www\.)[^\s<>"']+|\b(?:[a-z0-9-]+\.)+(?:com|in|net|org|co|info|xyz|top|club|online|site|live|icu|buzz|tk|ml|ga|cf|gq|work|click|link|ly|gl|gd|me|io|cc|at|shop|loan|win|sbi|app|fun|cfd|sbs|cyou|monster|bid|rest|vip)\b(?:\/[^\s<>"']*)?)/gi;
  const EMAIL_IN_TEXT = /[\w.+-]+@((?:[\w-]+\.)+[\w-]{2,})/g;

  function levelFor(score) {
    if (score === 0) return 'none';
    if (score < 30) return 'low';
    if (score < 60) return 'medium';
    return 'high';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Build HTML with <mark> around every matched range
  function highlight(text, ranges, lang) {
    if (!ranges.length) return escapeHtml(text);
    ranges.sort((a, b) => a.s - b.s || b.e - a.e);
    const merged = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r.s < last.e) {
        last.e = Math.max(last.e, r.e);
        if (!last.titles.includes(r.title)) last.titles.push(r.title);
      } else merged.push({ s: r.s, e: r.e, titles: [r.title] });
    }
    let html = '', pos = 0;
    for (const m of merged) {
      html += escapeHtml(text.slice(pos, m.s));
      const tip = m.titles.map(x => x[lang] || x.en).join(' • ');
      html += `<mark class="hl" tabindex="0" title="${escapeHtml(tip)}" data-tip="${escapeHtml(tip)}">${escapeHtml(text.slice(m.s, m.e))}</mark>`;
      pos = m.e;
    }
    return html + escapeHtml(text.slice(pos));
  }

  /* ---------- Main entry ---------- */
  function analyze(input, type = 'auto', lang = 'en') {
    const text = (input || '').trim();
    if (!text) return null;

    let mode = type;
    if (mode === 'auto') mode = (/^\S+$/.test(text) && text.includes('.')) ? 'link' : 'message';

    const findings = [];
    const urls = [];

    if (mode === 'link') {
      const r = analyzeUrl(text);
      urls.push(r);
      findings.push(...r.findings);
    } else {
      const ranges = [];
      for (const rule of MSG_RULES) {
        let hits = [];
        for (const re of rule.patterns) {
          re.lastIndex = 0;
          let m;
          while ((m = re.exec(text)) !== null) {
            if (!m[0].length) { re.lastIndex++; continue; }
            if (rule.negate && NEGATION.test(text.slice(Math.max(0, m.index - 14), m.index))) continue;
            hits.push(m[0]);
            ranges.push({ s: m.index, e: m.index + m[0].length, title: rule.title });
          }
        }
        if (hits.length) {
          const uniq = [];
          hits.forEach(h => { h = h.trim(); if (!uniq.some(u => u.toLowerCase() === h.toLowerCase())) uniq.push(h); });
          findings.push({ ...rule, detail: uniq.slice(0, 3).join(' · ') });
        }
      }

      // links inside the message
      URL_IN_TEXT.lastIndex = 0;
      let m; const seen = new Set();
      while ((m = URL_IN_TEXT.exec(text)) !== null) {
        if (text[m.index - 1] === '@') continue;                 // part of an email address
        const u = m[0].replace(/[.,!?;:)\]]+$/, '');
        ranges.push({ s: m.index, e: m.index + u.length, title: LINK_RULE.title });
        if (seen.has(u)) continue; seen.add(u);
        const r = analyzeUrl(u);
        if (r.ok) urls.push(r);
      }
      if (urls.length) {
        findings.push({ ...LINK_RULE, detail: urls.map(u => u.url).join(' · ') });
        const byId = {};
        for (const u of urls) for (const f of u.findings) {
          if (!byId[f.id]) byId[f.id] = { ...f, detail: f.detail || u.domain };
        }
        findings.push(...Object.values(byId));
      }

      // email sender checks
      EMAIL_IN_TEXT.lastIndex = 0;
      const lower = text.toLowerCase();
      const mentionsBrand = Object.keys(BRANDS).some(b => lower.includes(b)) || /\bbank\b|बैंक/.test(lower);
      let em;
      while ((em = EMAIL_IN_TEXT.exec(text)) !== null) {
        const domain = em[1].toLowerCase();
        const nd = normalise(domain);
        const brand = Object.keys(BRANDS).find(b => nd.includes(b) && !isOfficial(domain, BRANDS[b]));
        if (brand && !findings.some(f => f.id === 'email_brand')) {
          findings.push({ ...EMAIL_BRAND, detail: em[0] });
          ranges.push({ s: em.index, e: em.index + em[0].length, title: EMAIL_BRAND.title });
        } else if (FREE_MAIL.includes(domain) && mentionsBrand && !findings.some(f => f.id === 'email_free')) {
          findings.push({ ...EMAIL_FREE, detail: em[0] });
          ranges.push({ s: em.index, e: em.index + em[0].length, title: EMAIL_FREE.title });
        }
      }

      // shouting
      const letters = text.replace(/[^A-Za-z]/g, '');
      const caps = text.replace(/[^A-Z]/g, '');
      if ((text.match(/!/g) || []).length >= 3 || (letters.length > 20 && caps.length / letters.length > 0.5)) {
        findings.push({ ...SHOUT_RULE });
      }

      var highlightHtml = highlight(text, ranges, lang);
    }

    const score = Math.min(100, findings.reduce((s, f) => s + f.weight, 0));

    // which lesson explains this best? (module with the highest total weight)
    const modTotals = {};
    findings.forEach(f => { modTotals[f.module] = (modTotals[f.module] || 0) + f.weight; });
    const topModule = Object.keys(modTotals).sort((a, b) => modTotals[b] - modTotals[a])[0] || null;

    findings.sort((a, b) => b.weight - a.weight);

    return { mode, text, score, level: levelFor(score), findings, urls, topModule,
             highlightHtml: highlightHtml || null };
  }

  return { analyze, analyzeUrl, mainDomain, RULE_COUNT: MSG_RULES.length + Object.keys(URL_TEXT).length + 4 };
})();

if (typeof module !== 'undefined') module.exports = Checker;
