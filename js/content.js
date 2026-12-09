/* =========================================================
   CyberKavach — Learning content, quizzes and checker samples
   Every text has an English (en) and Hindi (hi) version.
   To add a lesson: copy one module object and edit it.
   ========================================================= */

const MODULES = [
  /* ---------------- 1. UPI ---------------- */
  {
    id: 'upi', icon: '💸',
    title: { en: 'UPI & QR Code Fraud', hi: 'UPI और QR कोड धोखाधड़ी' },
    summary: { en: "Scammers make you pay while you think you're receiving money.",
               hi: 'ठग आपसे भुगतान करवा लेते हैं, जबकि आपको लगता है कि पैसे मिल रहे हैं।' },
    how: { en: "A stranger says they sent money by mistake, or that you've won cashback. They send a 'collect request' or a QR code and ask you to enter your UPI PIN to 'receive' it. Entering the PIN actually sends money FROM your account.",
           hi: "कोई अनजान व्यक्ति कहता है कि उसने गलती से पैसे भेज दिए या आपको कैशबैक मिला है। वह 'कलेक्ट रिक्वेस्ट' या QR कोड भेजकर पैसे 'पाने' के लिए UPI PIN डालने को कहता है। PIN डालते ही पैसे आपके खाते से चले जाते हैं।" },
    redFlags: {
      en: ['Asked to enter UPI PIN to receive money', "A QR code sent to you to 'receive' a payment", "Unknown 'collect request' for an amount", 'Pressure to act before an offer expires'],
      hi: ['पैसे पाने के लिए UPI PIN डालने को कहा जाना', "पेमेंट 'पाने' के लिए QR कोड भेजा जाना", 'किसी रकम की अनजान कलेक्ट रिक्वेस्ट', 'ऑफ़र ख़त्म होने से पहले जल्दी करने का दबाव']
    },
    whatToDo: {
      en: ['Remember: a PIN or QR scan is NEVER needed to receive money', 'Decline collect requests you were not expecting', 'Lost money? Call 1930 right away and report at cybercrime.gov.in'],
      hi: ['याद रखें: पैसे पाने के लिए कभी PIN या QR स्कैन की ज़रूरत नहीं होती', 'जिस कलेक्ट रिक्वेस्ट की उम्मीद न हो, उसे अस्वीकार करें', 'पैसे गए? तुरंत 1930 पर कॉल करें और cybercrime.gov.in पर शिकायत करें']
    },
    sim: {
      from: { en: 'SMS from +91 7XXXX XXX21', hi: '+91 7XXXX XXX21 से SMS' },
      segments: [
        { en: 'Congratulations! ', hi: 'बधाई हो! ', flag: { en: 'Unexpected prize message', hi: 'अचानक इनाम का मैसेज' } },
        { en: 'You have won ₹2,500 cashback. ', hi: 'आपने ₹2,500 का कैशबैक जीता है। ', flag: { en: 'Too-good-to-be-true reward', hi: 'सच होने के लिए बहुत अच्छा इनाम' } },
        { en: 'Scan the QR code and enter your UPI PIN ', hi: 'QR कोड स्कैन करें और अपना UPI PIN डालें ', flag: { en: 'A PIN is only for PAYING, never for receiving', hi: 'PIN सिर्फ़ भुगतान के लिए होता है, पैसे पाने के लिए नहीं' } },
        { en: 'to receive the amount. ', hi: 'ताकि रकम आपको मिल सके। ', flag: null },
        { en: 'Offer valid for 30 minutes only!', hi: 'ऑफ़र सिर्फ़ 30 मिनट के लिए!', flag: { en: 'Artificial urgency', hi: 'बनावटी जल्दबाज़ी' } }
      ]
    },
    quiz: [
      { q: { en: "Someone sends you a QR code so you can 'receive' ₹500. What happens if you scan it and enter your PIN?",
             hi: "कोई आपको ₹500 'पाने' के लिए QR कोड भेजता है। स्कैन करके PIN डालने पर क्या होगा?" },
        options: { en: ['You receive ₹500', 'Money is sent FROM your account', 'Nothing happens', 'Your bank verifies the sender'],
                   hi: ['आपको ₹500 मिलेंगे', 'आपके खाते से पैसे चले जाएँगे', 'कुछ नहीं होगा', 'बैंक भेजने वाले की जाँच करेगा'] },
        answer: 1,
        explain: { en: 'Scanning a QR code and entering a PIN always means you are paying.', hi: 'QR स्कैन करके PIN डालने का मतलब हमेशा भुगतान करना होता है।' } },
      { q: { en: 'Do you need to enter your UPI PIN to receive money?', hi: 'क्या पैसे पाने के लिए UPI PIN डालना ज़रूरी है?' },
        options: { en: ['Yes, always', 'Only above ₹2,000', 'No, never', 'Only for QR payments'],
                   hi: ['हाँ, हमेशा', 'सिर्फ़ ₹2,000 से ज़्यादा पर', 'नहीं, कभी नहीं', 'सिर्फ़ QR पेमेंट में'] },
        answer: 2,
        explain: { en: 'Money comes into your account automatically. A PIN is only for sending.', hi: 'पैसे अपने-आप आपके खाते में आते हैं। PIN सिर्फ़ भेजने के लिए है।' } },
      { q: { en: 'You lost money in a UPI scam. What should you do first?', hi: 'UPI ठगी में पैसे चले गए। सबसे पहले क्या करें?' },
        options: { en: ['Wait a week', 'Call 1930 and report immediately', 'Post on social media', 'Pay the scammer more for a refund'],
                   hi: ['एक हफ़्ता इंतज़ार करें', 'तुरंत 1930 पर कॉल करके शिकायत करें', 'सोशल मीडिया पर पोस्ट करें', 'रिफ़ंड के लिए ठग को और पैसे दें'] },
        answer: 1,
        explain: { en: 'Reporting quickly gives the best chance of freezing the money.', hi: 'जल्दी शिकायत करने से पैसे रोके जाने की संभावना सबसे ज़्यादा होती है।' } }
    ]
  },

  /* ---------------- 2. KYC / bank / bill alerts ---------------- */
  {
    id: 'kyc', icon: '🏦',
    title: { en: 'Fake KYC, Bank & Bill Alerts', hi: 'नकली KYC, बैंक और बिल अलर्ट' },
    summary: { en: 'Messages pretending to be your bank or electricity board, threatening to block you.',
               hi: 'बैंक या बिजली विभाग बनकर भेजे गए मैसेज, जो सेवा बंद करने की धमकी देते हैं।' },
    how: { en: 'The message claims your bank account, SIM or electricity will be blocked today unless you update KYC or pay a pending bill — using a link or a phone number they give you. The link leads to a fake page that steals your login or card details.',
           hi: 'मैसेज में दावा होता है कि KYC अपडेट न करने या बिल न भरने पर आज ही आपका बैंक खाता, सिम या बिजली बंद हो जाएगी — और इसके लिए उनका दिया लिंक या नंबर इस्तेमाल करने को कहा जाता है। लिंक नकली पेज पर ले जाता है जो आपकी लॉगिन या कार्ड जानकारी चुरा लेता है।' },
    redFlags: {
      en: ["Threat to block your account or cut power 'today'", 'A link to a website that is not the official one', 'Asks for PAN, Aadhaar or card details through a link', "Starts with 'Dear Customer' instead of your name"],
      hi: ["'आज ही' खाता बंद करने या बिजली काटने की धमकी", 'ऐसी वेबसाइट का लिंक जो आधिकारिक नहीं है', 'लिंक के ज़रिए PAN, आधार या कार्ड की जानकारी माँगना', "आपके नाम की जगह 'प्रिय ग्राहक' से शुरुआत"]
    },
    whatToDo: {
      en: ['Never update KYC through links — use the official app or visit the branch', 'Check the sender and the exact website address', 'Call the number printed on your card or the official website'],
      hi: ['KYC कभी लिंक से अपडेट न करें — आधिकारिक ऐप इस्तेमाल करें या शाखा जाएँ', 'भेजने वाले और वेबसाइट का सटीक पता जाँचें', 'कार्ड पर छपे या आधिकारिक वेबसाइट पर दिए नंबर पर कॉल करें']
    },
    sim: {
      from: { en: 'SMS from VK-XYZBNK', hi: 'VK-XYZBNK से SMS' },
      segments: [
        { en: 'Dear Customer, ', hi: 'प्रिय ग्राहक, ', flag: { en: 'Generic greeting — your bank knows your name', hi: 'सामान्य संबोधन — आपका बैंक आपका नाम जानता है' } },
        { en: 'your account will be BLOCKED today ', hi: 'आपका खाता आज ही बंद कर दिया जाएगा ', flag: { en: 'Threat + urgency', hi: 'धमकी + जल्दबाज़ी' } },
        { en: 'due to pending KYC. ', hi: 'क्योंकि KYC बाकी है। ', flag: { en: 'KYC is never updated by SMS link', hi: 'KYC कभी SMS लिंक से अपडेट नहीं होता' } },
        { en: 'Update now: http://xyzbank-kyc-verify.top ', hi: 'अभी अपडेट करें: http://xyzbank-kyc-verify.top ', flag: { en: 'Fake website: hyphens + .top ending', hi: 'नकली वेबसाइट: हाइफ़न + .top एंडिंग' } },
        { en: '- Team XYZ Bank', hi: '- टीम XYZ बैंक', flag: null }
      ]
    },
    quiz: [
      { q: { en: "SMS: 'Your account will be blocked today, update KYC at this link.' What should you do?",
             hi: "SMS: 'आपका खाता आज बंद हो जाएगा, इस लिंक पर KYC अपडेट करें।' आपको क्या करना चाहिए?" },
        options: { en: ['Click the link quickly', 'Ignore the link and contact the bank via its official app or branch', 'Reply with your PAN number', 'Forward it to friends'],
                   hi: ['जल्दी से लिंक पर क्लिक करें', 'लिंक छोड़ें और आधिकारिक ऐप या शाखा से बैंक से संपर्क करें', 'PAN नंबर भेजकर जवाब दें', 'दोस्तों को फ़ॉरवर्ड करें'] },
        answer: 1,
        explain: { en: 'Always reach your bank through channels you already trust.', hi: 'बैंक से हमेशा उन्हीं माध्यमों से संपर्क करें जिन पर आपको पहले से भरोसा है।' } },
      { q: { en: 'Which website address is most likely fake?', hi: 'कौन-सा वेबसाइट पता सबसे ज़्यादा नकली लगता है?' },
        options: { en: ['onlinesbi.sbi', 'hdfcbank.com', 'sbi-kyc-update.xyz', 'icicibank.com'],
                   hi: ['onlinesbi.sbi', 'hdfcbank.com', 'sbi-kyc-update.xyz', 'icicibank.com'] },
        answer: 2,
        explain: { en: 'It uses the bank name plus hyphens and a .xyz ending — a typical look-alike.', hi: 'इसमें बैंक का नाम, हाइफ़न और .xyz एंडिंग है — नकल वाली साइट का आम तरीका।' } },
      { q: { en: 'A message says your electricity will be cut tonight unless you call a number. This is most likely:',
             hi: 'मैसेज कहता है कि किसी नंबर पर कॉल न करने पर आज रात बिजली कट जाएगी। यह ज़्यादातर:' },
        options: { en: ['A genuine notice', 'A scam using fear and urgency', 'A government scheme', 'A routine billing update'],
                   hi: ['असली सूचना है', 'डर और जल्दबाज़ी वाली ठगी है', 'सरकारी योजना है', 'सामान्य बिल अपडेट है'] },
        answer: 1,
        explain: { en: 'Check your bill only in the official app or website of your electricity provider.', hi: 'अपना बिल सिर्फ़ बिजली कंपनी के आधिकारिक ऐप या वेबसाइट पर जाँचें।' } }
    ]
  },

  /* ---------------- 3. Phishing links ---------------- */
  {
    id: 'links', icon: '🔗',
    title: { en: 'Phishing Links & Fake Websites', hi: 'फ़िशिंग लिंक और नकली वेबसाइट' },
    summary: { en: 'Fake websites copy real ones to steal passwords and card details.',
               hi: 'नकली वेबसाइटें असली की नकल करके पासवर्ड और कार्ड की जानकारी चुराती हैं।' },
    how: { en: "Scam links hide behind short links (bit.ly), misspelled names (amaz0n), extra words (paytm-rewards-claim) or unusual endings like .xyz and .top. The page looks real but sends whatever you type to the scammer. The real owner of a site is the part just before the first single '/'.",
           hi: "ठगी वाले लिंक छोटे लिंक (bit.ly), गलत स्पेलिंग (amaz0n), जोड़े गए शब्द (paytm-rewards-claim) या .xyz और .top जैसी असामान्य एंडिंग के पीछे छुपे होते हैं। पेज असली लगता है, पर आप जो भी टाइप करते हैं वह ठग के पास जाता है। साइट का असली मालिक वह हिस्सा है जो पहले अकेले '/' से ठीक पहले आता है।" },
    redFlags: {
      en: ['Misspelled brand names or extra words in the address', 'Short links that hide the destination', 'Unusual endings like .xyz, .top, .click', 'Asks for login or card details right after you click'],
      hi: ['पते में ब्रांड की गलत स्पेलिंग या अतिरिक्त शब्द', 'छोटे लिंक जो असली पता छुपाते हैं', '.xyz, .top, .click जैसी असामान्य एंडिंग', 'क्लिक करते ही लॉगिन या कार्ड की जानकारी माँगना']
    },
    whatToDo: {
      en: ['Type the website address yourself or use the official app', 'Long-press (phone) or hover (computer) to preview a link first', 'Paste doubtful links into the CyberKavach checker'],
      hi: ['वेबसाइट का पता ख़ुद टाइप करें या आधिकारिक ऐप इस्तेमाल करें', 'लिंक को पहले देखने के लिए फ़ोन पर दबाकर रखें या कंप्यूटर पर माउस ले जाएँ', 'शक वाले लिंक CyberKavach चेकर में डालकर जाँचें']
    },
    sim: {
      from: { en: 'Email from delivery-update@shipping-notice.top', hi: 'delivery-update@shipping-notice.top से ईमेल' },
      segments: [
        { en: 'Your order #4821 could not be delivered. ', hi: 'आपका ऑर्डर #4821 डिलीवर नहीं हो सका। ', flag: { en: 'Unexpected delivery problem to make you click', hi: 'क्लिक करवाने के लिए डिलीवरी की झूठी समस्या' } },
        { en: 'Confirm your address and pay a ₹25 redelivery fee ', hi: 'अपना पता कन्फ़र्म करें और ₹25 री-डिलीवरी फ़ीस भरें ', flag: { en: 'Tiny fee to collect your card details', hi: 'कार्ड की जानकारी लेने के लिए छोटी-सी फ़ीस' } },
        { en: 'at http://amaz0n-delivery.top/pay ', hi: 'http://amaz0n-delivery.top/pay पर ', flag: { en: "Look-alike name ('0' instead of 'o') and .top ending", hi: "नकली नाम ('o' की जगह '0') और .top एंडिंग" } },
        { en: 'within 12 hours. ', hi: '12 घंटे के अंदर। ', flag: { en: 'Artificial deadline', hi: 'बनावटी समय-सीमा' } },
        { en: 'Thank you for shopping with us.', hi: 'हमारे साथ ख़रीदारी के लिए धन्यवाद।', flag: null }
      ]
    },
    quiz: [
      { q: { en: "In 'http://paytm.com.verify-login.xyz/pay', who really owns the website?", hi: "'http://paytm.com.verify-login.xyz/pay' में वेबसाइट का असली मालिक कौन है?" },
        options: { en: ['paytm.com', 'verify-login.xyz', 'pay', 'http'], hi: ['paytm.com', 'verify-login.xyz', 'pay', 'http'] },
        answer: 1,
        explain: { en: "The owner is the last part before the first '/': verify-login.xyz. 'paytm.com' is just a decoy in front.", hi: "मालिक पहले '/' से ठीक पहले का हिस्सा है: verify-login.xyz। 'paytm.com' सिर्फ़ धोखा देने के लिए आगे लगाया गया है।" } },
      { q: { en: 'Why are short links (like bit.ly/...) risky in unexpected messages?', hi: 'अनजान मैसेज में छोटे लिंक (जैसे bit.ly/...) जोखिम भरे क्यों हैं?' },
        options: { en: ['They are always viruses', 'They hide the real destination', 'They are slower', 'They cost money'],
                   hi: ['वे हमेशा वायरस होते हैं', 'वे असली पता छुपाते हैं', 'वे धीमे होते हैं', 'उनमें पैसे लगते हैं'] },
        answer: 1,
        explain: { en: "Short links aren't always bad, but you can't see where they lead.", hi: 'छोटे लिंक हमेशा बुरे नहीं होते, पर यह नहीं दिखता कि वे कहाँ ले जाएँगे।' } },
      { q: { en: "What's the safest way to open your bank's website?", hi: 'बैंक की वेबसाइट खोलने का सबसे सुरक्षित तरीका क्या है?' },
        options: { en: ['Click the link in an SMS', 'Click the first search ad', 'Type the official address yourself or use the official app', 'Use a link from a WhatsApp group'],
                   hi: ['SMS वाले लिंक पर क्लिक करें', 'सर्च के पहले विज्ञापन पर क्लिक करें', 'आधिकारिक पता ख़ुद टाइप करें या आधिकारिक ऐप इस्तेमाल करें', 'WhatsApp ग्रुप के लिंक से खोलें'] },
        answer: 2,
        explain: { en: 'Going there yourself avoids look-alike links completely.', hi: 'ख़ुद पता टाइप करने से नकली लिंक का ख़तरा ही ख़त्म हो जाता है।' } }
    ]
  },

  /* ---------------- 4. OTP & remote access ---------------- */
  {
    id: 'otp', icon: '📱',
    title: { en: 'OTP & Remote-Access Scams', hi: 'OTP और रिमोट-एक्सेस ठगी' },
    summary: { en: "Callers pretend to help, then take your OTP or control of your phone.",
               hi: 'कॉल करने वाले मदद का बहाना बनाकर आपका OTP या फ़ोन का कंट्रोल ले लेते हैं।' },
    how: { en: "Callers pose as bank staff, customer care or delivery agents. They ask for the OTP 'to verify' or 'to cancel a transaction', or ask you to install a screen-sharing app like AnyDesk so they can 'help'. With your OTP or screen, they empty your account.",
           hi: "कॉल करने वाले ख़ुद को बैंक कर्मचारी, कस्टमर केयर या डिलीवरी एजेंट बताते हैं। वे 'वेरिफ़ाई करने' या 'ट्रांज़ैक्शन रद्द करने' के लिए OTP माँगते हैं, या 'मदद' के लिए AnyDesk जैसा स्क्रीन-शेयरिंग ऐप इंस्टॉल करवाते हैं। OTP या स्क्रीन मिलते ही वे खाता ख़ाली कर देते हैं।" },
    redFlags: {
      en: ['Anyone asking for your OTP, PIN or CVV', 'Asked to install AnyDesk, TeamViewer or an .apk file', "'Customer care' numbers from search ads or SMS", 'Caller already knows some of your details to seem genuine'],
      hi: ['कोई भी आपका OTP, PIN या CVV माँगे', 'AnyDesk, TeamViewer या .apk फ़ाइल इंस्टॉल करने को कहा जाए', "सर्च विज्ञापन या SMS से मिले 'कस्टमर केयर' नंबर", 'असली लगने के लिए कॉलर को आपकी कुछ जानकारी पहले से पता हो']
    },
    whatToDo: {
      en: ['Never share an OTP — banks never ask for it', "Never install apps at a caller's request", 'Hang up and call the official number yourself'],
      hi: ['OTP कभी शेयर न करें — बैंक इसे कभी नहीं माँगते', 'कॉलर के कहने पर कभी कोई ऐप इंस्टॉल न करें', 'फ़ोन काटें और ख़ुद आधिकारिक नंबर पर कॉल करें']
    },
    sim: {
      from: { en: 'Phone call transcript', hi: 'फ़ोन कॉल की बातचीत' },
      segments: [
        { en: "Hello sir, I'm calling from your bank's card department. ", hi: 'नमस्ते सर, मैं आपके बैंक के कार्ड विभाग से बोल रहा हूँ। ', flag: { en: "Unverified caller claiming to be the bank", hi: 'बिना पुष्टि के ख़ुद को बैंक बताने वाला कॉलर' } },
        { en: 'There is a suspicious ₹19,999 transaction on your card. ', hi: 'आपके कार्ड पर ₹19,999 का संदिग्ध ट्रांज़ैक्शन है। ', flag: { en: 'Fear to make you panic', hi: 'घबराहट पैदा करने के लिए डर' } },
        { en: 'To cancel it, tell me the OTP you just received ', hi: 'इसे रद्द करने के लिए अभी आया OTP बताइए ', flag: { en: 'OTP request — the OTP actually APPROVES a payment', hi: 'OTP की माँग — असल में OTP भुगतान को मंज़ूरी देता है' } },
        { en: 'and install AnyDesk so I can fix it for you.', hi: 'और AnyDesk इंस्टॉल कीजिए ताकि मैं ठीक कर सकूँ।', flag: { en: 'Remote-access app = full control of your phone', hi: 'रिमोट-एक्सेस ऐप = आपके फ़ोन का पूरा कंट्रोल' } }
      ]
    },
    quiz: [
      { q: { en: "A 'bank employee' calls and asks for the OTP to stop a fraud transaction. You should:", hi: "'बैंक कर्मचारी' फ़ोन करके फ़्रॉड ट्रांज़ैक्शन रोकने के लिए OTP माँगता है। आपको:" },
        options: { en: ['Share it quickly', 'Share only half of it', 'Refuse and hang up — banks never ask for OTP', 'Send it by SMS instead'],
                   hi: ['जल्दी बता देना चाहिए', 'आधा OTP बताना चाहिए', 'मना करके फ़ोन काट देना चाहिए — बैंक OTP नहीं माँगते', 'SMS से भेज देना चाहिए'] },
        answer: 2,
        explain: { en: 'An OTP approves a transaction. Sharing it hands over your money.', hi: 'OTP ट्रांज़ैक्शन को मंज़ूरी देता है। इसे बताना अपने पैसे सौंपने जैसा है।' } },
      { q: { en: "Why is installing AnyDesk at a stranger's request dangerous?", hi: 'किसी अनजान के कहने पर AnyDesk इंस्टॉल करना ख़तरनाक क्यों है?' },
        options: { en: ['It slows the phone', 'It lets them see and control your screen, including OTPs', 'It uses mobile data', 'It is illegal'],
                   hi: ['फ़ोन धीमा हो जाता है', 'वे आपकी स्क्रीन देख और चला सकते हैं, OTP भी', 'मोबाइल डेटा ख़र्च होता है', 'यह गैरक़ानूनी है'] },
        answer: 1,
        explain: { en: 'Screen-sharing apps are legitimate tools, but in a scammer\'s hands they give full access.', hi: 'स्क्रीन-शेयरिंग ऐप असली टूल हैं, पर ठग के हाथ में ये पूरा एक्सेस दे देते हैं।' } },
      { q: { en: "Where should you find a company's customer care number?", hi: 'किसी कंपनी का कस्टमर केयर नंबर कहाँ से लेना चाहिए?' },
        options: { en: ['A search-engine ad', 'An SMS from an unknown number', "The company's official website or app", 'A social media comment'],
                   hi: ['सर्च इंजन का विज्ञापन', 'अनजान नंबर से आया SMS', 'कंपनी की आधिकारिक वेबसाइट या ऐप', 'सोशल मीडिया का कमेंट'] },
        answer: 2,
        explain: { en: 'Scammers buy ads and post fake helpline numbers online.', hi: 'ठग विज्ञापन ख़रीदते हैं और ऑनलाइन नकली हेल्पलाइन नंबर डालते हैं।' } }
    ]
  },

  /* ---------------- 5. Job / task / lottery ---------------- */
  {
    id: 'job', icon: '💼',
    title: { en: 'Job, Task & Lottery Scams', hi: 'नौकरी, टास्क और लॉटरी ठगी' },
    summary: { en: 'Easy money offers that end with you paying fees you never get back.',
               hi: 'आसान कमाई के ऑफ़र, जिनमें आख़िर में आप ऐसी फ़ीस भरते हैं जो वापस नहीं मिलती।' },
    how: { en: "You're offered money for liking videos, rating hotels or 'part-time tasks', or told you won a lottery. Small payouts build trust first. Then you must pay 'registration', 'tax' or 'investment' amounts to unlock bigger earnings — which never come.",
           hi: "आपको वीडियो लाइक करने, होटल रेट करने या 'पार्ट-टाइम टास्क' के पैसे देने का ऑफ़र मिलता है, या बताया जाता है कि आपकी लॉटरी लगी है। पहले छोटी रकम देकर भरोसा जीता जाता है। फिर बड़ी कमाई 'अनलॉक' करने के लिए 'रजिस्ट्रेशन', 'टैक्स' या 'निवेश' के नाम पर पैसे भरवाए जाते हैं — जो कभी वापस नहीं आते।" },
    redFlags: {
      en: ['High pay for very simple tasks', 'You must pay a fee to get a job or claim a prize', 'Recruiter talks only on WhatsApp or Telegram', "You 'won' a lottery you never entered"],
      hi: ['बहुत आसान काम के लिए बहुत ज़्यादा पैसे', 'नौकरी या इनाम के लिए फ़ीस भरनी पड़े', 'रिक्रूटर सिर्फ़ WhatsApp या Telegram पर बात करे', "ऐसी लॉटरी 'जीती' जिसमें आपने भाग ही नहीं लिया"]
    },
    whatToDo: {
      en: ['Real employers never charge you to hire you', "Verify the company on its official website", "Never 'invest' to unlock earnings — stop and report"],
      hi: ['असली कंपनियाँ नौकरी देने के पैसे नहीं लेतीं', 'कंपनी को उसकी आधिकारिक वेबसाइट पर जाँचें', "कमाई 'अनलॉक' करने के लिए कभी निवेश न करें — रुकें और शिकायत करें"]
    },
    sim: {
      from: { en: 'WhatsApp from +44 7XXX XXX912', hi: '+44 7XXX XXX912 से WhatsApp' },
      segments: [
        { en: 'Hi! We are hiring for a part-time job. ', hi: 'नमस्ते! हम पार्ट-टाइम जॉब के लिए भर्ती कर रहे हैं। ', flag: { en: 'Unsolicited job offer from a foreign number', hi: 'विदेशी नंबर से बिना माँगे नौकरी का ऑफ़र' } },
        { en: 'Earn ₹3,000 daily ', hi: 'रोज़ ₹3,000 कमाएं ', flag: { en: 'Unrealistic pay', hi: 'अविश्वसनीय कमाई' } },
        { en: 'just by liking YouTube videos. ', hi: 'सिर्फ़ YouTube वीडियो लाइक करके। ', flag: { en: 'Suspiciously simple task', hi: 'शक पैदा करने वाला आसान काम' } },
        { en: 'Pay ₹499 registration fee ', hi: '₹499 रजिस्ट्रेशन फ़ीस भरें ', flag: { en: 'Real jobs never charge you a fee', hi: 'असली नौकरी में कभी फ़ीस नहीं लगती' } },
        { en: 'and contact our HR on Telegram.', hi: 'और Telegram पर हमारे HR से संपर्क करें।', flag: { en: 'Moves you to a private app', hi: 'आपको प्राइवेट ऐप पर ले जाना' } }
      ]
    },
    quiz: [
      { q: { en: "A company asks for a ₹999 'registration fee' before giving you a job. This is:", hi: "नौकरी देने से पहले कंपनी ₹999 'रजिस्ट्रेशन फ़ीस' माँगती है। यह:" },
        options: { en: ['Normal practice', 'A common sign of a job scam', 'Required by law', "A deposit you'll get back"],
                   hi: ['सामान्य बात है', 'नौकरी ठगी का आम संकेत है', 'क़ानूनन ज़रूरी है', 'जमा राशि है जो वापस मिलेगी'] },
        answer: 1,
        explain: { en: 'Genuine employers pay you — they do not charge you to join.', hi: 'असली कंपनियाँ आपको पैसे देती हैं — जुड़ने के पैसे नहीं लेतीं।' } },
      { q: { en: "You earned ₹150 for liking videos and now must 'invest' ₹5,000 to withdraw. You should:", hi: "वीडियो लाइक करके ₹150 कमाए, अब निकालने के लिए ₹5,000 'निवेश' करने को कहा गया। आपको:" },
        options: { en: ['Invest to unlock earnings', 'Stop and report it', 'Invest a smaller amount', 'Ask friends to join'],
                   hi: ['कमाई अनलॉक करने के लिए निवेश करें', 'रुकें और शिकायत करें', 'थोड़ी कम रकम निवेश करें', 'दोस्तों को भी जोड़ें'] },
        answer: 1,
        explain: { en: 'The small payout was bait. Every new payment will be followed by another demand.', hi: 'छोटी रकम चारा थी। हर नए भुगतान के बाद एक नई माँग आएगी।' } },
      { q: { en: "You're told you won a lottery you never entered. What is true?", hi: 'आपको बताया गया कि ऐसी लॉटरी लगी है जिसमें आपने भाग नहीं लिया। क्या सही है?' },
        options: { en: ["You can't win a lottery you never entered", "It's your lucky day", 'Pay the tax to claim it', 'Reply to confirm'],
                   hi: ['जिसमें भाग नहीं लिया, वह लॉटरी आप जीत नहीं सकते', 'आज आपका भाग्यशाली दिन है', 'टैक्स भरकर इनाम ले लें', 'कन्फ़र्म करने के लिए जवाब दें'] },
        answer: 0,
        explain: { en: "If you didn't enter, there is no prize — only a fee they want you to pay.", hi: 'अगर आपने भाग नहीं लिया, तो कोई इनाम नहीं है — सिर्फ़ फ़ीस है जो वे आपसे भरवाना चाहते हैं।' } }
    ]
  },

  /* ---------------- 6. Digital arrest ---------------- */
  {
    id: 'arrest', icon: '🚔',
    title: { en: 'Digital Arrest & Fake Officials', hi: 'डिजिटल अरेस्ट और नकली अधिकारी' },
    summary: { en: 'Fake police or CBI officers scare you on video calls and demand money.',
               hi: 'नकली पुलिस या CBI अधिकारी वीडियो कॉल पर डराकर पैसे माँगते हैं।' },
    how: { en: "Fraudsters pose as police, CBI, customs or courier staff. They claim a parcel with illegal items or a criminal case is linked to your name, keep you on a video call for hours ('digital arrest'), tell you not to inform anyone, and demand money to 'verify' or 'clear' your name.",
           hi: "ठग ख़ुद को पुलिस, CBI, कस्टम या कूरियर कर्मचारी बताते हैं। वे कहते हैं कि आपके नाम से ग़ैरक़ानूनी सामान वाला पार्सल या आपराधिक केस जुड़ा है, आपको घंटों वीडियो कॉल पर रखते हैं ('डिजिटल अरेस्ट'), किसी को न बताने को कहते हैं और नाम 'साफ़' करने के लिए पैसे माँगते हैं।" },
    redFlags: {
      en: ['Claims of a parcel with drugs or a case in your name', 'Video calls with uniforms or fake police stations', 'Told not to tell family or disconnect the call', "Demand to transfer money for 'verification'"],
      hi: ['आपके नाम पर ड्रग्स वाले पार्सल या केस का दावा', 'वर्दी या नकली थाने के साथ वीडियो कॉल', 'परिवार को न बताने या कॉल न काटने को कहा जाना', "'वेरिफ़िकेशन' के लिए पैसे ट्रांसफ़र करने की माँग"]
    },
    whatToDo: {
      en: ["There is no 'digital arrest' in Indian law — it's always a scam", 'Disconnect and tell a family member right away', 'Report at 1930 or cybercrime.gov.in'],
      hi: ["भारतीय क़ानून में 'डिजिटल अरेस्ट' जैसा कुछ नहीं है — यह हमेशा ठगी है", 'कॉल काटें और तुरंत परिवार के किसी सदस्य को बताएँ', '1930 या cybercrime.gov.in पर शिकायत करें']
    },
    sim: {
      from: { en: 'Video call from "Cyber Crime HQ"', hi: '"साइबर क्राइम मुख्यालय" से वीडियो कॉल' },
      segments: [
        { en: 'This is Inspector Sharma from the cyber crime branch. ', hi: 'मैं साइबर क्राइम ब्रांच से इंस्पेक्टर शर्मा बोल रहा हूँ। ', flag: { en: 'Unverified "official" on a call', hi: 'कॉल पर बिना पुष्टि वाला "अधिकारी"' } },
        { en: 'A parcel in your name with illegal drugs was seized. ', hi: 'आपके नाम का ग़ैरक़ानूनी ड्रग्स वाला पार्सल पकड़ा गया है। ', flag: { en: 'Fear story to shock you', hi: 'चौंकाने के लिए डर वाली कहानी' } },
        { en: 'You are under digital arrest. ', hi: 'आप डिजिटल अरेस्ट में हैं। ', flag: { en: "'Digital arrest' does not exist in law", hi: "'डिजिटल अरेस्ट' क़ानून में मौजूद नहीं है" } },
        { en: 'Do not tell your family or disconnect this call. ', hi: 'परिवार को मत बताइए और कॉल मत काटिए। ', flag: { en: 'Isolation tactic', hi: 'अकेला करने की चाल' } },
        { en: 'Transfer ₹50,000 for verification.', hi: 'वेरिफ़िकेशन के लिए ₹50,000 ट्रांसफ़र कीजिए।', flag: { en: 'Real officials never ask for money like this', hi: 'असली अधिकारी कभी ऐसे पैसे नहीं माँगते' } }
      ]
    },
    quiz: [
      { q: { en: "Is 'digital arrest' over a video call a real legal procedure in India?", hi: "क्या वीडियो कॉल पर 'डिजिटल अरेस्ट' भारत में असली क़ानूनी प्रक्रिया है?" },
        options: { en: ['Yes', 'Only for serious crimes', "No, it's a scam tactic", 'Only if the officer shows ID'],
                   hi: ['हाँ', 'सिर्फ़ गंभीर अपराधों में', 'नहीं, यह ठगी की चाल है', 'सिर्फ़ तब जब अधिकारी ID दिखाए'] },
        answer: 2,
        explain: { en: 'Police do not arrest or question people this way, and never collect money over calls.', hi: 'पुलिस इस तरह गिरफ़्तारी या पूछताछ नहीं करती और कॉल पर कभी पैसे नहीं लेती।' } },
      { q: { en: 'A caller says a drug parcel in your name was seized and asks for money to clear it. You should:', hi: 'कॉलर कहता है कि आपके नाम का ड्रग्स पार्सल पकड़ा गया और मामला निपटाने के लिए पैसे माँगता है। आपको:' },
        options: { en: ['Pay quickly to avoid arrest', 'Disconnect, inform family, and report to 1930', 'Keep the call secret', 'Share your Aadhaar to prove innocence'],
                   hi: ['गिरफ़्तारी से बचने के लिए जल्दी पैसे दें', 'कॉल काटें, परिवार को बताएँ और 1930 पर शिकायत करें', 'कॉल की बात छुपाकर रखें', 'बेगुनाही साबित करने के लिए आधार शेयर करें'] },
        answer: 1,
        explain: { en: 'Talking to someone you trust breaks the fear the scammer depends on.', hi: 'किसी भरोसेमंद से बात करने से वह डर टूट जाता है जिस पर ठग निर्भर है।' } },
      { q: { en: "Why do scammers tell you not to disconnect or tell anyone?", hi: 'ठग कॉल न काटने या किसी को न बताने के लिए क्यों कहते हैं?' },
        options: { en: ['For your privacy', 'To isolate you so no one stops the scam', "It's a police rule", 'To save call charges'],
                   hi: ['आपकी प्राइवेसी के लिए', 'आपको अकेला करने के लिए ताकि कोई ठगी न रोक सके', 'यह पुलिस का नियम है', 'कॉल का ख़र्च बचाने के लिए'] },
        answer: 1,
        explain: { en: 'Secrecy is the scammer\'s most important tool.', hi: 'गोपनीयता ठग का सबसे बड़ा हथियार है।' } }
    ]
  }
];

/* ---------- Ready-made examples for the checker (great for live demos) ---------- */
const SAMPLES = [
  { label: { en: 'Fake KYC SMS', hi: 'नकली KYC SMS' },
    text: 'Dear Customer, your SBI YONO account will be BLOCKED today. Update your PAN/KYC immediately at http://sbi-kyc-update.xyz/login' },
  { label: { en: 'UPI cashback trap', hi: 'UPI कैशबैक जाल' },
    text: 'Congratulations! You have won Rs 5,000 cashback from PhonePe. Scan the QR code to receive the money and enter your UPI PIN to claim now.' },
  { label: { en: 'Task job offer', hi: 'टास्क जॉब ऑफ़र' },
    text: 'Part-time job! Earn ₹3000 daily by liking YouTube videos. Simple tasks, work from home. WhatsApp HR on 98765 43210. Registration fee ₹499 only.' },
  { label: { en: 'Digital arrest call', hi: 'डिजिटल अरेस्ट कॉल' },
    text: 'This is a CBI officer. A parcel in your name with drugs was seized by customs. You are under digital arrest. Install AnyDesk and do not disconnect the call. Do not tell your family.' },
  { label: { en: 'Look-alike link', hi: 'नकली लिंक' },
    text: 'http://paytm-rewards.claim-now.top/verify?user=8812' },
  { label: { en: 'Hindi SMS', hi: 'हिंदी SMS' },
    text: 'प्रिय ग्राहक, आपका बैंक खाता आज ही बंद कर दिया जाएगा। तुरंत KYC अपडेट करें: http://bank-kyc-update.top' },
  { label: { en: 'Normal message', hi: 'सामान्य मैसेज' },
    text: 'Hi Riya, the meeting has moved to 4 pm tomorrow. See you at the office.' }
];

// map lesson -> report category (used for "Report this" pre-fill)
const MODULE_TO_CATEGORY = { upi: 'upi', kyc: 'banking', links: 'phishing', otp: 'otp', job: 'job', arrest: 'impersonation' };
