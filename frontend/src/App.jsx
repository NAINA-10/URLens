import React, { useState, useEffect, useRef } from "react";
import jsQR from "jsqr";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Search,
  Layers,
  History,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Trash2,
  ScanLine,
  Globe,
  Code2,
  Info,
  Volume2,
  Square,
  Sun,
  Moon,
  Share2,
  Check,
  Eye,
  X,
  Loader2,
  RotateCcw,
  QrCode,
  ClipboardPaste,
  FileDown,
  CornerDownRight,
  Sparkles,
  Camera,
  SwitchCamera,
  Languages,
  BarChart3,
  Flame,
  BadgeCheck,
  Clock,
  ListFilter,
} from "lucide-react";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ""
).replace(/\/+$/, "");

const UI_COPY = {
  en: {
    tagline: "Link & QR Safety Checker",
    heroTitle: "Check if a link or QR code is safe before you open it.",
    heroSub: "Paste any link, a multi-link email/WhatsApp forward, or scan a QR code with your camera.",
    placeholder: "Paste link or full email / WhatsApp message...",
    pasteBtn: "Paste",
    camBtn: "Live Cam",
    qrBtn: "QR Image",
    checkBtn: "Check",
    checkingBtn: "Scanning...",
    tryExample: "Try an example:",
    safetyScore: "Safety Score",
    readAloud: "Read Aloud",
    stopVoice: "Stop",
    shareBtn: "Share",
    warnFamily: "Warn Family",
    copied: "Copied!",
    savePdf: "Save PDF Report",
    whatToDo: "What should you do?",
    whoOwns: "Who actually owns this website?",
    tapPart: "Tap any piece of the link below to inspect what it does:",
    safetyChecksTitle: "Multi-Point Safety & Page Inspection",
    quizBtn: "Test Eyes",
    metricsBtn: "Model Metrics",
    explainTitle: "Explainable AI Score Breakdown",
    verifiedBrand: "Verified Popular Brand",
    standardDomain: "Standard / Unverified Domain",
    lookalikeBadge: "Lookalike / Spoof Trap",
    batchTitle: "Multi-Link Email / Message Batch Scan",
    batchInspectBtn: "Full X-Ray",
    pillars: {
      encryption: "Encryption & SSL",
      brand: "Brand & Domain Age",
      structure: "URL Structure",
      intel: "Threat Feeds & Page",
    },
    verdicts: {
      "Safe to Open": "Safe to Open",
      "Be Careful": "Be Careful",
      "Stop — Likely Fake or Scam": "Stop — Likely Fake or Scam",
      "Stop — Confirmed Scam / Malware Link": "Stop — Confirmed Scam / Malware Link",
    },
    actionTips: {
      low: "You can open this link normally. Still, only enter passwords if you expected to visit this site.",
      medium: "Do not type passwords, OTPs, or bank details here unless you are 100% sure who owns this website.",
      high: "Do not open this link, and do not share any personal details, OTPs, or passwords.",
    },
  },
  hi: {
    tagline: "लिंक और QR सुरक्षा जांच",
    heroTitle: "लिंक या QR कोड खोलने से पहले जांचें कि वह सुरक्षित है या नहीं।",
    heroSub: "कोई भी लिंक, कई लिंक वाला ईमेल/WhatsApp संदेश पेस्ट करें या कैमरे से QR स्कैन करें।",
    placeholder: "लिंक या पूरा ईमेल / WhatsApp संदेश यहाँ पेस्ट करें...",
    pasteBtn: "पेस्ट",
    camBtn: "कैमरा QR",
    qrBtn: "QR फोटो",
    checkBtn: "जांचें",
    checkingBtn: "जांच जारी...",
    tryExample: "उदाहरण आज़माएं:",
    safetyScore: "सुरक्षा स्कोर",
    readAloud: "सुनें",
    stopVoice: "रोकें",
    shareBtn: "शेयर करें",
    warnFamily: "परिवार को सतर्क करें",
    copied: "कॉपी हो गया!",
    savePdf: "PDF रिपोर्ट",
    whatToDo: "आपको क्या करना चाहिए?",
    whoOwns: "इस वेबसाइट का असली मालिक कौन है?",
    tapPart: "लिंक के किसी भी हिस्से पर टैप करके उसका मतलब जानें:",
    safetyChecksTitle: "विस्तृत सुरक्षा और वेबसाइट पेज की जांच",
    quizBtn: "पहचान टेस्ट",
    metricsBtn: "AI मॉडल डेटा",
    explainTitle: "AI सुरक्षा स्कोर का विभाजन (Explainable AI)",
    verifiedBrand: "प्रमाणित लोकप्रिय वेबसाइट",
    standardDomain: "सामान्य / अप्रमाणित डोमेन",
    lookalikeBadge: "नकली / हमशक्ल वेबसाइट जाल",
    batchTitle: "संदेश में मिले सभी लिंक की एक साथ जांच",
    batchInspectBtn: "पूरी जांच",
    pillars: {
      encryption: "गोपनीयता लॉक (SSL)",
      brand: "ब्रांड और डोमेन की उम्र",
      structure: "लिंक की बनावट",
      intel: "थ्रेट फ़ीड और पेज जांच",
    },
    verdicts: {
      "Safe to Open": "खोलने के लिए सुरक्षित",
      "Be Careful": "सावधान रहें",
      "Stop — Likely Fake or Scam": "रुकें — नकली या धोखाधड़ी लिंक",
      "Stop — Confirmed Scam / Malware Link": "खतरा — प्रमाणित स्कैम / मैलवेयर लिंक",
    },
    actionTips: {
      low: "आप यह लिंक सामान्य रूप से खोल सकते हैं। फिर भी, पासवर्ड तभी डालें जब आपको इस साइट की उम्मीद हो।",
      medium: "जब तक आपको वेबसाइट के असली मालिक पर 100% भरोसा न हो, यहाँ पासवर्ड, OTP या बैंक विवरण न डालें।",
      high: "इस लिंक को बिल्कुल न खोलें, और कोई भी व्यक्तिगत जानकारी, OTP या पासवर्ड साझा न करें।",
    },
  },
};

const SIGNAL_HI_MAP = {
  privacy: {
    pass: {
      label: "गोपनीयता लॉक सक्रिय (HTTPS)",
      detail: "आपका कनेक्शन सुरक्षित और एन्क्रिप्टेड है। यहाँ भेजी गई जानकारी को कोई बाहरी व्यक्ति नहीं पढ़ सकता।",
    },
    warn: {
      label: "असत्यापित सुरक्षा लॉक",
      detail: "लिंक सुरक्षित होने का दावा करता है, लेकिन इसके सुरक्षा प्रमाणपत्र की पुष्टि नहीं हो सकी।",
    },
    fail: {
      label: "कोई गोपनीयता लॉक नहीं (HTTP)",
      detail: "यह साइट सुरक्षित नहीं है। यहाँ कभी भी पासवर्ड, OTP या बैंक कार्ड नंबर न डालें।",
    },
  },
  brand: {
    pass: {
      label: "असली डोमेन प्रारूप",
      detail: "यह एक सामान्य वेबसाइट नाम है और किसी बैंक या लोकप्रिय ब्रांड की नकल नहीं करता।",
    },
    warn: {
      label: "छिपा हुआ गंतव्य (शॉर्ट लिंक)",
      detail: "यह एक छोटा किया गया लिंक है जो क्लिक करने से पहले असली वेबसाइट का पता छुपाता है।",
    },
    fail: {
      label: "नकली या हमशक्ल ब्रांड जाल",
      detail: "सावधान! यह वेबसाइट नाम किसी असली बैंक या कंपनी की नकल करने या कच्चे IP नंबर का उपयोग कर रहा है।",
    },
  },
  domain_age: {
    pass: {
      label: "पुरानी और स्थापित वेबसाइट",
      detail: "यह डोमेन लंबे समय से पंजीकृत है, जो वास्तविक वेबसाइटों की पहचान है।",
    },
    warn: {
      label: "अपेक्षाकृत नया डोमेन",
      detail: "यह वेबसाइट कुछ ही महीने पहले बनी है। यदि यह किसी बड़े बैंक का दावा करे तो सावधान रहें।",
    },
    fail: {
      label: "बिल्कुल नई बनी वेबसाइट",
      detail: "यह वेबसाइट 30 दिन से भी कम समय पहले बनाई गई है। अधिकतर धोखाधड़ी साइटें बिल्कुल नई होती हैं।",
    },
  },
  keywords: {
    pass: {
      label: "कोई भ्रामक शब्द नहीं",
      detail: "इस लिंक में 'तुरंत KYC अपडेट' या 'अकाउंट वेरीफाई' जैसे डराने वाले शब्द नहीं हैं।",
    },
    warn: {
      label: "लॉगिन / वेरीफाई शब्द मौजूद",
      detail: "इस लिंक में लॉगिन या खाता सत्यापन से जुड़े शब्द हैं; भेजने वाले की पुष्टि करें।",
    },
    fail: {
      label: "धोखाधड़ी वाले लालची शब्द",
      detail: "इस लिंक में घबराहट पैदा करने वाले शब्द (जैसे login, verify, kyc, update) शामिल हैं।",
    },
  },
  readability: {
    pass: {
      label: "साफ और पढ़ने योग्य लिंक",
      detail: "वेबसाइट का नाम स्पष्ट, सामान्य लंबाई का और आसानी से पढ़ने योग्य है।",
    },
    warn: {
      label: "असामान्य रूप से लंबा या बेतरतीब नाम",
      detail: "वेबसाइट का नाम बहुत लंबा है या इसमें अनियमित अक्षरों का उपयोग किया गया है।",
    },
    fail: {
      label: "छुपा हुआ रीडायरेक्ट जाल",
      detail: "असली पते को छुपाने के लिए लिंक में अतिरिक्त डैश या '@' जैसे चिह्नों का उपयोग किया गया है।",
    },
  },
  html_form: {
    pass: {
      label: "कोई संदिग्ध पासवर्ड बॉक्स नहीं",
      detail: "पेज की जांच में कोई संदिग्ध पासवर्ड बॉक्स या बाहरी डेटा चोरी करने वाला फॉर्म नहीं मिला।",
    },
    warn: {
      label: "लॉगिन / पासवर्ड पेज",
      detail: "इस पेज पर पासवर्ड या OTP बॉक्स है। विवरण तभी डालें जब आप ऊपर लिखे मालिक पर भरोसा करते हों।",
    },
    fail: {
      label: "असुरक्षित पासवर्ड या बाहरी फॉर्म खतरा",
      detail: "यह पेज बिना सुरक्षा लॉक के पासवर्ड मांग रहा है या आपका डेटा किसी दूसरी वेबसाइट पर भेज रहा है।",
    },
  },
};

const SAMPLE_URLS = [
  { label: "Safe Website (GitHub)", url: "https://github.com/login" },
  { label: "Lookalike Trap (hdfcbnk)", url: "http://hdfcbnk.com/login/verify" },
  { label: "Punycode Spoof (xn--)", url: "http://xn--pple-43d.com/signin" },
];

const SCAN_STEPS = [
  "Unpacking link, unrolling redirects & checking OpenPhish / URLhaus feeds...",
  "Testing SSL lock, WHOIS domain age, Punycode & HTML forms...",
  "Computing LightGBM / Random Forest explainable risk score...",
];

const QUIZ_QUESTIONS = [
  {
    prompt: "You get a message asking you to confirm a payment. Which link is real?",
    options: [
      {
        text: "https://paypaI.com/signin",
        isSafe: false,
        reason: "Look closely at the 'l' — it is actually a capital 'I' (paypaI.com), a classic lookalike trick.",
      },
      {
        text: "https://www.paypal.com/signin",
        isSafe: true,
        reason: "Correct! It uses the genuine paypal.com domain with a valid HTTPS privacy lock.",
      },
    ],
  },
  {
    prompt: "An SMS says you won a festival voucher. Which link actually belongs to Amazon?",
    options: [
      {
        text: "http://amazon.in.claim-free-voucher.test/win",
        isSafe: false,
        reason: "Trap! 'amazon.in' is only a subdomain here. The real owner at the end is 'claim-free-voucher.test'.",
      },
      {
        text: "https://www.amazon.in/gp/help",
        isSafe: true,
        reason: "Correct! 'amazon.in' sits right before the first single slash, proving Amazon owns it.",
      },
    ],
  },
  {
    prompt: "Your bank alerts you that your KYC is expiring tonight. Which link is safe?",
    options: [
      {
        text: "https://onlinesbi.sbi",
        isSafe: true,
        reason: "Correct! Official banks use their verified domain and encrypted HTTPS connections.",
      },
      {
        text: "http://sbi-kyc-urgent-verify.test/update",
        isSafe: false,
        reason: "Scam! It has no privacy lock (http://), uses urgent fear words ('urgent-verify'), and isn't owned by SBI.",
      },
    ],
  },
  {
    prompt: "You see a login page address using numbers instead of a domain name. What should you think?",
    options: [
      {
        text: "http://192.0.2.45/bank/login",
        isSafe: false,
        reason: "Risky! Real banks and major services use named domains, not raw IP addresses, especially over plain HTTP.",
      },
      {
        text: "https://netbanking.hdfcbank.com/netbanking/",
        isSafe: true,
        reason: "Correct! The domain ends in hdfcbank.com and uses HTTPS.",
      },
    ],
  },
  {
    prompt: "A link starts with 'xn--' in the web address. What trick is that usually hiding?",
    options: [
      {
        text: "http://xn--pple-43d.com/signin",
        isSafe: false,
        reason: "Punycode / IDN homograph trick! Attackers use lookalike characters from other scripts to mimic brands like Apple.",
      },
      {
        text: "https://appleid.apple.com/",
        isSafe: true,
        reason: "Correct! It clearly belongs to apple.com and uses HTTPS.",
      },
    ],
  },
  {
    prompt: "A friend forwards a 'free movie pass' link with extra hyphens and random words. Which is safer to inspect carefully?",
    options: [
      {
        text: "http://netflix-free-login-security-check.test/auth",
        isSafe: false,
        reason: "Red flag! Stacking brand names with extra hyphens and words like 'free', 'login', and 'security-check' is common in fake pages.",
      },
      {
        text: "https://www.netflix.com/login",
        isSafe: true,
        reason: "Correct! The actual domain is netflix.com.",
      },
    ],
  },
  {
    prompt: "You get a parcel delivery text with a shortened link. Why can't you trust a short link at first glance?",
    options: [
      {
        text: "https://bit.ly/3xK9pQr — 'IndiaPost parcel held, pay ₹19 fee'",
        isSafe: false,
        reason: "Shorteners hide the real destination until opened or unrolled. Always verify delivery updates on the official site or app.",
      },
      {
        text: "https://www.indiapost.gov.in/",
        isSafe: true,
        reason: "Correct! It uses an official government domain (.gov.in) with HTTPS.",
      },
    ],
  },
  {
    prompt: "A job offer email asks you to enter your password on a form link. Which one is a spoof?",
    options: [
      {
        text: "http://linkedln-careers-portal.test/signin",
        isSafe: false,
        reason: "Look closely at 'linkedln' — the 'i' is replaced with a lowercase 'L' ('l'), and it isn't linkedin.com.",
      },
      {
        text: "https://www.linkedin.com/jobs/",
        isSafe: true,
        reason: "Correct! It uses linkedin.com with HTTPS.",
      },
    ],
  },
  {
    prompt: "Which detail is the safest way to check who actually owns a website link?",
    options: [
      {
        text: "Check the root domain right before the first single slash (/)",
        isSafe: true,
        reason: "Correct! Everything before the first single slash tells you the real host/domain you are connecting to.",
      },
      {
        text: "Trust the page because it has a padlock icon or mentions a bank name in the path",
        isSafe: false,
        reason: "Careful! Even scam sites can get HTTPS or put a bank's name in a subdomain or path.",
      },
    ],
  },
  {
    prompt: "A message says 'Your account will be deleted in 2 hours unless you verify now.' What is this tactic?",
    options: [
      {
        text: "Artificial urgency meant to make you rush without checking the link",
        isSafe: true,
        reason: "Correct! Scammers create panic and time pressure so you click and type details before thinking.",
      },
      {
        text: "Proof that the message came from an official security team",
        isSafe: false,
        reason: "Not necessarily — fake alerts commonly use countdowns and threats to rush victims.",
      },
    ],
  },
];

function extractAllUrlsFromText(rawText) {
  const trimmed = rawText.trim();
  const globalRegex = /(https?:\/\/[^\s<>"']+|(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[^\s<>"']*)?)/gi;
  const matches = trimmed.match(globalRegex) || [];
  const seen = new Set();
  const urls = [];

  for (const m of matches) {
    const cleaned = m.replace(/[.,!?;:)\]]+$/, "");
    if (cleaned.includes(".") && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      urls.push(cleaned);
    }
  }
  return urls;
}

function DomainFavicon({ domain, darkMode }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [domain]);

  if (!domain || imgFailed) {
    return (
      <div
        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
          darkMode
            ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
            : "bg-indigo-50 border-indigo-200 text-indigo-600"
        }`}
      >
        <Globe className="w-5 h-5" />
      </div>
    );
  }

  return (
    <div
      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${
        darkMode ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
      }`}
    >
      <img
        src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`}
        alt={`${domain} icon`}
        className="w-6 h-6 object-contain"
        onError={() => setImgFailed(true)}
      />
    </div>
  );
}

export default function App() {
  const [urlInput, setUrlInput] = useState("");
  const [smartNotice, setSmartNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [scannedAt, setScannedAt] = useState("");
  const [activePart, setActivePart] = useState("domain");
  const [showTech, setShowTech] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);

  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("urlens_lang") || "en";
    } catch {
      return "en";
    }
  });
  const t = UI_COPY[lang] || UI_COPY.en;

  const [benchmarksOpen, setBenchmarksOpen] = useState(false);
  const [benchmarksData, setBenchmarksData] = useState(null);
  const [benchmarksLoading, setBenchmarksLoading] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [facingMode, setFacingMode] = useState("environment");
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const qrInputRef = useRef(null);

  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem("urlens_theme");
      return saved ? saved === "dark" : true;
    } catch {
      return true;
    }
  });

  const [quizOpen, setQuizOpen] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("urlens_history") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("urlens_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem("urlens_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem("urlens_lang", lang);
  }, [lang]);

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const openBenchmarksModal = async () => {
    setBenchmarksOpen(true);
    setBenchmarksLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/benchmarks`);
      const data = await res.json();
      setBenchmarksData(data);
    } catch {
      setBenchmarksData({ error: "Could not load benchmark report from backend." });
    } finally {
      setBenchmarksLoading(false);
    }
  };

  const stopCameraStream = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const closeCameraModal = () => {
    stopCameraStream();
    setCameraOpen(false);
    setCameraError("");
  };

  const processDecodedQrPayload = (rawQrText, sourceLabel) => {
    const qrText = rawQrText.trim();
    if (qrText.toLowerCase().startsWith("upi://")) {
      setError(
        `This is a UPI payment QR code (${qrText.slice(0, 48)}...), not a website link. Verify the recipient name in your payment app before paying.`
      );
      return;
    }

    const urls = extractAllUrlsFromText(qrText);
    if (!urls.length) {
      setError(`QR code contains plain text ("${qrText.slice(0, 60)}"), not a website link.`);
      return;
    }

    const extracted = urls[0];
    const notice = `${sourceLabel}: inspecting hidden link "${extracted}"`;
    setUrlInput(extracted);
    handleScan(extracted, notice);
  };

  useEffect(() => {
    if (!cameraOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      stopCameraStream();
      setCameraError("");

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Camera access requires localhost or an HTTPS connection.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        const scanFrame = () => {
          if (cancelled || !videoRef.current || !canvasRef.current) return;
          const vid = videoRef.current;
          const canvas = canvasRef.current;

          if (vid.readyState === vid.HAVE_ENOUGH_DATA && vid.videoWidth > 0) {
            canvas.width = vid.videoWidth;
            canvas.height = vid.videoHeight;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);

            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: "dontInvert",
            });

            if (code && code.data) {
              closeCameraModal();
              processDecodedQrPayload(code.data, "Live Camera QR decoded");
              return;
            }
          }

          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        if (!cancelled) {
          if (err.name === "NotAllowedError") {
            setCameraError("Camera permission denied. Allow camera access in your browser and retry.");
          } else if (err.name === "NotFoundError") {
            setCameraError("No camera found on this device. Use 'QR Image' to upload a screenshot.");
          } else {
            setCameraError("Could not start camera. Close other apps using the camera and retry.");
          }
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen, facingMode]);

  const stopSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleSpeak = () => {
    if (!result || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();

    const localizedVerdict = t.verdicts[result.verdict] || result.verdict;
    const localizedTip = t.actionTips[result.risk_level] || result.action_tip;

    const spokenMessage =
      lang === "hi"
        ? `${localizedVerdict}। सुरक्षा स्कोर ${Math.round(result.trust_score)} प्रतिशत है। असली वेबसाइट मालिक ${result.parts.domain} है। ${localizedTip}`
        : `${localizedVerdict}. Safety score is ${Math.round(result.trust_score)} percent. ${result.summary} ${result.owner_note} What you should do: ${localizedTip}`;

    const utterance = new SpeechSynthesisUtterance(spokenMessage);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleShareWarning = async () => {
    if (!result) return;
    const score = Math.round(result.trust_score);
    const localizedVerdict = t.verdicts[result.verdict] || result.verdict;
    const localizedTip = t.actionTips[result.risk_level] || result.action_tip;

    const shareText =
      result.risk_level === "low"
        ? `✅ URLens Safety Check: ${result.normalized_url} — "${localizedVerdict}" (${score}%).`
        : `⚠️ URLens Safety Warning: ${result.normalized_url} — "${localizedVerdict}" (${score}%). ${localizedTip}`;

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSmartPasteButton = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText.trim()) {
        setError("Your clipboard is empty. Copy a link, email, or WhatsApp message first.");
        return;
      }
      setUrlInput(clipText);
      handleScan(clipText);
    } catch {
      setError("Clipboard permission blocked by browser. Paste directly into the box with Ctrl+V.");
    }
  };

  const handleQrFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setError("");
    setSmartNotice("");

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (!code || !code.data) {
          setError("No readable QR code found in that image. Try a clearer screenshot.");
          return;
        }

        processDecodedQrPayload(code.data, "QR Image decoded");
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async (rawTarget = urlInput, customNotice = "", forceSingle = false) => {
    const extractedUrls = extractAllUrlsFromText(rawTarget);
    if (!extractedUrls.length) {
      setError("No valid website link found in your text.");
      return;
    }

    stopSpeech();
    setCopied(false);
    setLoading(true);
    setScanStep(0);
    setError("");

    const stepTimer1 = setTimeout(() => setScanStep(1), 280);
    const stepTimer2 = setTimeout(() => setScanStep(2), 580);
    const minVisualDelay = new Promise((resolve) => setTimeout(resolve, 850));

    try {
      // Multi-Link Batch Mode when 2+ links are pasted in an email/message
      if (extractedUrls.length > 1 && !forceSingle) {
        setSmartNotice(`Batch Scanner found ${extractedUrls.length} links in your message and inspected all of them.`);
        const [response] = await Promise.all([
          fetch(`${API_URL}/api/scan-batch`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ urls: extractedUrls }),
          }),
          minVisualDelay,
        ]);

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.detail || "Could not batch scan links.");
        }

        setBatchResult(data);
        setResult(null);
        return;
      }

      // Single Link Deep X-Ray Mode
      const cleanUrl = extractedUrls[0];
      const wasExtracted = cleanUrl.toLowerCase() !== rawTarget.trim().toLowerCase();
      setUrlInput(cleanUrl);
      if (customNotice) {
        setSmartNotice(customNotice);
      } else if (wasExtracted) {
        setSmartNotice(`Smart Paste extracted "${cleanUrl}" from your message.`);
      } else {
        setSmartNotice("");
      }

      const [response] = await Promise.all([
        fetch(`${API_URL}/api/scan`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: cleanUrl }),
        }),
        minVisualDelay,
      ]);

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not check this link.");
      }

      const timestamp = new Date().toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      });

      if (!forceSingle) {
        setBatchResult(null);
      }
      setResult(data);
      setScannedAt(timestamp);
      setActivePart("domain");
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.normalized_url !== data.normalized_url);
        return [
          {
            normalized_url: data.normalized_url,
            domain: data.parts.domain,
            verdict: data.verdict,
            trust_score: data.trust_score,
            risk_level: data.risk_level,
            scanned_at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
          ...filtered,
        ].slice(0, 6);
      });
    } catch (err) {
      setError(err.message || "Could not reach the scanner. Make sure the backend server is running.");
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setLoading(false);
    }
  };

  const resetQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleQuizAnswer = (idx, isSafe) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (isSafe) setQuizScore((s) => s + 1);
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 < QUIZ_QUESTIONS.length) {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      setQuizFinished(true);
    }
  };

  const getLocalizedSignal = (sig) => {
    if (lang !== "hi") {
      return {
        label: sig.label,
        detail: showTech ? sig.tech_detail : sig.simple_detail,
      };
    }
    const hiEntry = SIGNAL_HI_MAP[sig.id]?.[sig.status];
    if (!hiEntry) {
      return {
        label: sig.label,
        detail: showTech ? sig.tech_detail : sig.simple_detail,
      };
    }
    return {
      label: hiEntry.label,
      detail: showTech ? sig.tech_detail : hiEntry.detail,
    };
  };

  const formatDomainAge = (ageDays) => {
    if (ageDays === null || ageDays === undefined || ageDays < 0) {
      return lang === "hi" ? "उम्र अज्ञात" : "WHOIS Age Hidden";
    }
    if (ageDays < 30) {
      return lang === "hi" ? `सिर्फ ${ageDays} दिन पुराना` : `Created ${ageDays}d ago`;
    }
    if (ageDays < 365) {
      const months = Math.floor(ageDays / 30);
      return lang === "hi" ? `${months} महीने पुराना` : `${months} mo old`;
    }
    const years = (ageDays / 365.25).toFixed(1);
    return lang === "hi" ? `${years} वर्ष पुराना` : `${years} yrs old`;
  };

  const getPartExplanation = (partKey) => {
    if (!result) return "";
    const { protocol, subdomain, domain, path } = result.parts;

    if (partKey === "protocol") {
      return protocol === "https"
        ? "Protocol (https://): Good sign — this means a privacy lock is turned on so outsiders cannot read what you type."
        : "Protocol (http://): Warning — there is NO privacy lock on this link. Never enter passwords or card details.";
    }
    if (partKey === "subdomain") {
      return subdomain === "none" || subdomain === "www"
        ? `Subdomain (${subdomain}): Standard prefix. Scammers sometimes put fake brand names here, so always check the Root Domain next to it.`
        : `Subdomain (${subdomain}): This is just a sub-section created by the owner of "${domain}". Do not mistake this prefix for the real company name!`;
    }
    if (partKey === "domain") {
      return `Root Domain (${domain}): This is the MOST IMPORTANT part — it tells you the real website owner you are actually visiting.`;
    }
    return `Page Path (${path}): The specific folder or page inside ${domain} that this link wants to open.`;
  };

  const getTheme = (risk) => {
    if (risk === "low") {
      return {
        stroke: "#10b981",
        badge: darkMode
          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
          : "bg-emerald-50 text-emerald-800 border-emerald-300",
        tipBox: darkMode
          ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-200"
          : "bg-emerald-50 border-emerald-200 text-emerald-900",
        glow: darkMode
          ? "from-emerald-500/10 via-transparent to-transparent"
          : "from-emerald-500/5 via-transparent to-transparent",
        Icon: ShieldCheck,
      };
    }
    if (risk === "medium") {
      return {
        stroke: "#f59e0b",
        badge: darkMode
          ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
          : "bg-amber-50 text-amber-800 border-amber-300",
        tipBox: darkMode
          ? "bg-amber-950/40 border-amber-500/30 text-amber-200"
          : "bg-amber-50 border-amber-200 text-amber-900",
        glow: darkMode
          ? "from-amber-500/10 via-transparent to-transparent"
          : "from-amber-500/5 via-transparent to-transparent",
        Icon: AlertTriangle,
      };
    }
    return {
      stroke: "#ef4444",
      badge: darkMode
        ? "bg-red-500/15 text-red-300 border-red-500/40"
        : "bg-red-50 text-red-800 border-red-300",
      tipBox: darkMode
        ? "bg-red-950/40 border-red-500/30 text-red-200"
        : "bg-red-50 border-red-200 text-red-900",
      glow: darkMode
        ? "from-red-500/10 via-transparent to-transparent"
        : "from-red-500/5 via-transparent to-transparent",
      Icon: ShieldAlert,
    };
  };

  const theme = result ? getTheme(result.risk_level) : null;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = result
    ? circumference - (result.trust_score / 100) * circumference
    : circumference;

  const speechSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  const pageBg = darkMode
    ? "bg-[#09090b] bg-cyber-grid-dark text-zinc-100"
    : "bg-slate-50 bg-cyber-grid-light text-slate-900";
  const headerBg = darkMode
    ? "border-zinc-800/80 bg-zinc-950/75"
    : "border-slate-200 bg-white/85 shadow-xs";
  const cardBg = darkMode
    ? "bg-zinc-900/80 border-zinc-800"
    : "bg-white border-slate-200 shadow-sm";
  const subCardBg = darkMode
    ? "bg-zinc-950/85 border-zinc-800"
    : "bg-slate-100/85 border-slate-200";
  const mutedText = darkMode ? "text-zinc-400" : "text-slate-600";
  const subtleBtn = darkMode
    ? "bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800"
    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300";

  return (
    <div className={`min-h-screen relative overflow-x-hidden transition-colors duration-300 ${pageBg}`}>
      <div
        className={`no-print pointer-events-none fixed inset-0 bg-gradient-to-b ${
          theme ? theme.glow : "from-transparent via-transparent to-transparent"
        } transition-colors duration-700`}
      />

      {/* Top Navigation */}
      <header className={`no-print relative z-10 border-b backdrop-blur-md ${headerBg}`}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
                darkMode ? "bg-zinc-900 border-indigo-500/40" : "bg-indigo-50 border-indigo-200"
              }`}
            >
              <ScanLine className={`w-4 h-4 ${darkMode ? "text-indigo-400" : "text-indigo-600"}`} />
            </div>
            <span className="font-semibold tracking-tight text-lg">URLens</span>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full border hidden md:inline-block ${
                darkMode
                  ? "bg-zinc-900 text-zinc-400 border-zinc-800"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              {t.tagline}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setLang((prev) => (prev === "en" ? "hi" : "en"));
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                lang === "hi"
                  ? "bg-amber-500/15 text-amber-400 border-amber-500/40"
                  : subtleBtn
              }`}
            >
              <Languages className="w-3.5 h-3.5 text-indigo-500" />
              <span>{lang === "en" ? "हिंदी" : "EN"}</span>
            </button>

            <button
              type="button"
              onClick={openBenchmarksModal}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${subtleBtn}`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">{t.metricsBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetQuiz();
                setQuizOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                darkMode
                  ? "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30"
                  : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.quizBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Toggle theme"
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${subtleBtn}`}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {/* Hero & Search Bar */}
        <div className="no-print">
          <div className="max-w-2xl mx-auto text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3">
              {t.heroTitle}
            </h1>
            <p className={`text-base leading-relaxed ${mutedText}`}>
              {t.heroSub}
            </p>
          </div>

          <div className="max-w-3xl mx-auto mb-10">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScan();
              }}
              className={`flex flex-col md:flex-row gap-2 p-2 rounded-2xl border shadow-xl transition-colors ${
                darkMode
                  ? "bg-zinc-900/95 border-zinc-700/80 focus-within:border-indigo-400"
                  : "bg-white border-slate-300 focus-within:border-indigo-500"
              }`}
            >
              <div className="flex items-center gap-2.5 px-3 flex-1">
                <Search className={`w-5 h-5 shrink-0 ${mutedText}`} />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={t.placeholder}
                  className={`w-full bg-transparent text-base focus:outline-none py-2.5 ${
                    darkMode ? "text-zinc-100 placeholder:text-zinc-500" : "text-slate-900 placeholder:text-slate-400"
                  }`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleSmartPasteButton}
                  className={`inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${subtleBtn}`}
                >
                  <ClipboardPaste className="w-4 h-4 text-indigo-500" />
                  <span>{t.pasteBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setCameraOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${subtleBtn}`}
                >
                  <Camera className="w-4 h-4 text-indigo-500" />
                  <span>{t.camBtn}</span>
                </button>

                <input
                  ref={qrInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQrFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => qrInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${subtleBtn}`}
                >
                  <QrCode className="w-4 h-4 text-indigo-500" />
                  <span>{t.qrBtn}</span>
                </button>

                <button
                  type="submit"
                  disabled={loading || !urlInput.trim()}
                  className={`px-6 py-3 rounded-xl font-semibold text-sm sm:text-base disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0 cursor-pointer ${
                    darkMode
                      ? "bg-white text-zinc-950 hover:bg-zinc-200"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  {loading ? t.checkingBtn : t.checkBtn}
                </button>
              </div>
            </form>

            {/* Sample Test Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <span className={`text-xs ${mutedText}`}>{t.tryExample}</span>
              {SAMPLE_URLS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => handleScan(sample.url)}
                  disabled={loading}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${subtleBtn}`}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            {smartNotice && !error && (
              <div
                className={`mt-4 p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-center gap-2 ${
                  darkMode
                    ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-200"
                    : "bg-indigo-50 border-indigo-200 text-indigo-800"
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">{smartNotice}</span>
              </div>
            )}

            {/* Radar Pulse Scan Animation */}
            {loading && (
              <div className={`mt-6 p-6 rounded-2xl border ${cardBg} max-w-md mx-auto`}>
                <div className="flex flex-col items-center mb-5">
                  <div className="relative w-14 h-14 flex items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-indigo-500/30 animate-radar-ping" />
                    <div className="relative w-11 h-11 rounded-full bg-indigo-500/20 border border-indigo-400/50 flex items-center justify-center">
                      <ScanLine className="w-5 h-5 text-indigo-400 animate-pulse" />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {SCAN_STEPS.map((label, idx) => {
                    const done = scanStep > idx;
                    const active = scanStep === idx;
                    return (
                      <div key={idx} className="flex items-center gap-3 text-sm">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : active ? (
                          <Loader2 className="w-4 h-4 text-indigo-500 animate-spin shrink-0" />
                        ) : (
                          <div
                            className={`w-4 h-4 rounded-full border shrink-0 ${
                              darkMode ? "border-zinc-700" : "border-slate-300"
                            }`}
                          />
                        )}
                        <span
                          className={
                            done || active
                              ? "font-medium"
                              : darkMode
                              ? "text-zinc-500"
                              : "text-slate-400"
                          }
                        >
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <div
                className={`mt-4 p-4 rounded-xl border text-sm text-center ${
                  darkMode
                    ? "bg-red-500/10 border-red-500/30 text-red-200"
                    : "bg-red-50 border-red-200 text-red-800"
                }`}
              >
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Multi-Link Batch Scan Results Table */}
        {!loading && batchResult && (
          <div className={`mb-8 p-5 sm:p-6 rounded-2xl border space-y-4 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListFilter className="w-5 h-5 text-indigo-500" />
                <h2 className="font-semibold text-base sm:text-lg">{t.batchTitle}</h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`px-2.5 py-1 rounded-full border ${subCardBg}`}>
                  {batchResult.total_scanned} Links Found
                </span>
                {batchResult.high_risk_count > 0 && (
                  <span className="px-2.5 py-1 rounded-full border bg-red-500/15 border-red-500/40 text-red-400 font-semibold">
                    {batchResult.high_risk_count} Scam / High Risk
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {batchResult.results.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${subCardBg}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          item.risk_level === "low"
                            ? "bg-emerald-500"
                            : item.risk_level === "medium"
                            ? "bg-amber-500"
                            : "bg-red-500"
                        }`}
                      />
                      <span className="font-mono text-xs sm:text-sm font-semibold truncate">
                        {item.normalized_url}
                      </span>
                    </div>
                    <div className={`text-xs mt-1 pl-4 ${mutedText}`}>
                      {t.verdicts[item.verdict] || item.verdict} · Owner: <strong>{item.parts.domain}</strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-4 sm:pl-0 shrink-0">
                    <span
                      className={`text-sm font-bold ${
                        item.risk_level === "low"
                          ? "text-emerald-500"
                          : item.risk_level === "medium"
                          ? "text-amber-500"
                          : "text-red-500"
                      }`}
                    >
                      {Math.round(item.trust_score)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleScan(item.normalized_url, "", true)}
                      className={`text-xs font-medium px-3 py-1.5 rounded-lg border cursor-pointer ${subtleBtn}`}
                    >
                      {t.batchInspectBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Printable PDF Certificate Header */}
        {!loading && result && (
          <div className="hidden print-only mb-6 pb-4 border-b-2 border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-black">URLens Security Inspection Report</h1>
                <p className="text-xs text-slate-600 mt-1">
                  AI-Powered URL, Threat Feed, WHOIS & QR Verification Certificate
                </p>
              </div>
              <div className="text-right text-xs text-slate-700">
                <div>Checked: {scannedAt}</div>
                <div>Engine: LightGBM + OpenPhish/URLhaus</div>
              </div>
            </div>
            <div className="mt-3 text-xs font-mono break-all bg-slate-100 p-2 rounded">
              Inspected URL: {result.normalized_url}
            </div>
          </div>
        )}

        {/* Single-Link Results Dashboard */}
        {!loading && result && theme && (
          <div className="space-y-6">
            {/* Live Threat Feed Alert Banner */}
            {result.threat_feed_hit && (
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  darkMode
                    ? "bg-red-500/15 border-red-500/40 text-red-200"
                    : "bg-red-50 border-red-300 text-red-900"
                }`}
              >
                <Flame className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm leading-relaxed">
                  <span className="font-semibold block">
                    Live Threat Intelligence Match ({result.threat_feed_hit.source})
                  </span>
                  Flagged as <strong>{result.threat_feed_hit.threat_type}</strong> in global cyber-threat feeds.
                </div>
              </div>
            )}

            {/* Unrolled Shortener Banner */}
            {result.unrolled_from && (
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  darkMode
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                    : "bg-amber-50 border-amber-300 text-amber-900"
                }`}
              >
                <CornerDownRight className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm leading-relaxed break-all">
                  <span className="font-semibold block">Shortened Link Unmasked!</span>
                  <span className="font-mono">{result.unrolled_from}</span> automatically redirects to{" "}
                  <span className="font-mono font-semibold underline">{result.normalized_url}</span>.
                </div>
              </div>
            )}

            {/* Main Safety Verdict + Explainable AI Breakdown Card */}
            <div className={`p-6 sm:p-8 rounded-2xl border backdrop-blur-sm space-y-6 ${cardBg}`}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div
                  className={`flex flex-col items-center justify-center border-b md:border-b-0 md:border-r pb-6 md:pb-0 md:pr-6 ${
                    darkMode ? "border-zinc-800" : "border-slate-200"
                  }`}
                >
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="transparent"
                        stroke={darkMode ? "#27272a" : "#e2e8f0"}
                        strokeWidth="10"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="transparent"
                        stroke={theme.stroke}
                        strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold tracking-tight">
                        {Math.round(result.trust_score)}%
                      </span>
                      <span className={`text-xs font-medium ${mutedText}`}>{t.safetyScore}</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
                      <span
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-semibold border ${theme.badge}`}
                      >
                        <theme.Icon className="w-4 h-4" />
                        {t.verdicts[result.verdict] || result.verdict}
                      </span>

                      <div className="no-print flex flex-wrap items-center gap-2">
                        {speechSupported && (
                          <button
                            type="button"
                            onClick={handleSpeak}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                              isSpeaking
                                ? "bg-indigo-500/20 text-indigo-400 border-indigo-400/50"
                                : subtleBtn
                            }`}
                          >
                            {isSpeaking ? (
                              <>
                                <Square className="w-3.5 h-3.5 fill-current" />
                                {t.stopVoice}
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                                {t.readAloud}
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleShareWarning}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                            copied
                              ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/40"
                              : subtleBtn
                          }`}
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              {t.copied}
                            </>
                          ) : (
                            <>
                              <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                              {result.risk_level === "low" ? t.shareBtn : t.warnFamily}
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => window.print()}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${subtleBtn}`}
                        >
                          <FileDown className="w-3.5 h-3.5 text-indigo-500" />
                          {t.savePdf}
                        </button>
                      </div>
                    </div>

                    <p className="text-base sm:text-lg font-medium leading-relaxed">
                      {result.summary}
                    </p>
                  </div>

                  <div className={`p-4 rounded-xl border ${theme.tipBox} flex items-start gap-3`}>
                    <Info className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="text-sm leading-relaxed">
                      <span className="font-semibold block mb-0.5">{t.whatToDo}</span>
                      {t.actionTips[result.risk_level] || result.action_tip}
                    </div>
                  </div>
                </div>
              </div>

              {/* Explainable AI 4-Pillar Score Breakdown Bar */}
              {result.score_breakdown && (
                <div className={`pt-5 border-t ${darkMode ? "border-zinc-800/80" : "border-slate-200"}`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs uppercase tracking-wider font-semibold ${mutedText}`}>
                      {t.explainTitle}
                    </span>
                    <span className={`text-xs font-mono ${mutedText}`}>
                      ML Base Confidence: {Math.round(result.ml_confidence)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {result.score_breakdown.map((pillar) => {
                      const barColor =
                        pillar.score >= 75
                          ? "bg-emerald-500"
                          : pillar.score >= 45
                          ? "bg-amber-500"
                          : "bg-red-500";
                      return (
                        <div key={pillar.key} className={`p-3 rounded-xl border ${subCardBg}`}>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-medium truncate pr-1">
                              {t.pillars[pillar.key] || pillar.label}
                            </span>
                            <span className="font-mono font-bold">{pillar.score}%</span>
                          </div>
                          <div
                            className={`w-full h-2 rounded-full overflow-hidden ${
                              darkMode ? "bg-zinc-800" : "bg-slate-200"
                            }`}
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${barColor}`}
                              style={{ width: `${pillar.score}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive X-Ray URL Breakdown, Favicon & Domain Identity Card */}
            <div className={`p-5 sm:p-6 rounded-2xl border space-y-4 ${cardBg}`}>
              <div className="flex items-start gap-3.5">
                <DomainFavicon domain={result.parts.domain} darkMode={darkMode} />
                <div className="min-w-0 flex-1">
                  <div className={`text-xs uppercase tracking-wider font-medium ${mutedText}`}>
                    {t.whoOwns}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-lg font-semibold break-all">{result.parts.domain}</span>

                    {/* Identity Badge */}
                    {result.raw_features?.is_typosquat || result.raw_features?.is_punycode ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-red-500/15 border-red-500/40 text-red-400">
                        <ShieldAlert className="w-3 h-3" />
                        {t.lookalikeBadge}
                      </span>
                    ) : result.is_verified_brand ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-emerald-500/15 border-emerald-500/40 text-emerald-400">
                        <BadgeCheck className="w-3 h-3" />
                        {t.verifiedBrand}
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full border ${subCardBg} ${mutedText}`}>
                        {t.standardDomain}
                      </span>
                    )}

                    {/* WHOIS Domain Age Pill */}
                    <span className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${subCardBg} ${mutedText}`}>
                      <Clock className="w-3 h-3 text-indigo-500" />
                      {formatDomainAge(result.domain_age_days)}
                    </span>
                  </div>
                  <p className={`text-sm mt-1.5 ${mutedText}`}>{result.owner_note}</p>
                </div>
              </div>

              <div className={`pt-3 border-t ${darkMode ? "border-zinc-800/80" : "border-slate-200"}`}>
                <div className={`no-print text-xs mb-2.5 ${mutedText}`}>{t.tapPart}</div>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={() => setActivePart("protocol")}
                    className={`px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                      activePart === "protocol"
                        ? "ring-2 ring-indigo-500 font-semibold"
                        : "opacity-85 hover:opacity-100"
                    } ${
                      result.parts.protocol === "https"
                        ? darkMode
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-emerald-50 border-emerald-300 text-emerald-800"
                        : darkMode
                        ? "bg-red-500/10 border-red-500/30 text-red-300"
                        : "bg-red-50 border-red-300 text-red-800"
                    }`}
                  >
                    {result.parts.protocol}://
                  </button>

                  {result.parts.subdomain !== "none" && (
                    <button
                      type="button"
                      onClick={() => setActivePart("subdomain")}
                      className={`px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                        activePart === "subdomain"
                          ? "ring-2 ring-indigo-500 font-semibold"
                          : "opacity-85 hover:opacity-100"
                      } ${subCardBg}`}
                    >
                      {result.parts.subdomain}.
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActivePart("domain")}
                    className={`px-3 py-1.5 rounded-lg border font-semibold transition-all cursor-pointer ${
                      activePart === "domain" ? "ring-2 ring-indigo-500" : ""
                    } ${
                      darkMode
                        ? "bg-indigo-500/15 border-indigo-400/40 text-indigo-200"
                        : "bg-indigo-50 border-indigo-300 text-indigo-900"
                    }`}
                  >
                    {result.parts.domain}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivePart("path")}
                    className={`px-2.5 py-1.5 rounded-lg border max-w-xs truncate transition-all cursor-pointer ${
                      activePart === "path"
                        ? "ring-2 ring-indigo-500 font-semibold"
                        : "opacity-85 hover:opacity-100"
                    } ${subCardBg}`}
                  >
                    {result.parts.path}
                  </button>
                </div>

                <div className={`mt-3 p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed ${subCardBg}`}>
                  {getPartExplanation(activePart)}
                </div>
              </div>
            </div>

            {/* Multi-Point Safety & HTML Page Check (100% Localized) */}
            <div>
              <h2 className={`text-sm font-medium mb-3 px-1 ${mutedText}`}>
                {t.safetyChecksTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {result.signals.map((sig, idx) => {
                  const localized = getLocalizedSignal(sig);
                  return (
                    <div key={idx} className={`p-5 rounded-2xl border flex items-start gap-3.5 ${cardBg}`}>
                      {sig.status === "pass" && (
                        <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
                      )}
                      {sig.status === "warn" && (
                        <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      {sig.status === "fail" && (
                        <XCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <h3 className="text-base font-semibold">{localized.label}</h3>
                        <p className={`text-sm mt-1 leading-relaxed ${mutedText}`}>
                          {localized.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Technical Mode Toggle */}
            <div className="no-print pt-2">
              <button
                type="button"
                onClick={() => setShowTech(!showTech)}
                className={`inline-flex items-center gap-2 text-xs font-mono px-3.5 py-2 rounded-lg border transition-colors cursor-pointer ${subtleBtn}`}
              >
                <Code2 className="w-3.5 h-3.5 text-indigo-500" />
                {showTech ? "Hide Technical Details" : "Show Technical Details (For Developers / Viva)"}
              </button>

              {showTech && (
                <div className={`mt-4 p-6 rounded-2xl border space-y-5 ${cardBg}`}>
                  <div className={`flex items-center justify-between text-xs font-mono uppercase tracking-wider ${mutedText}`}>
                    <span className="inline-flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-indigo-500" />
                      18-Signal ML Feature Vector
                    </span>
                    <span>Trained Classifier</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                    <div className={`p-3 rounded-xl border ${subCardBg}`}>
                      <span className={`block ${mutedText}`}>Total URL Length</span>
                      <span className="text-sm font-semibold">{result.metrics.length} chars</span>
                    </div>
                    <div className={`p-3 rounded-xl border ${subCardBg}`}>
                      <span className={`block ${mutedText}`}>Hostname Shannon Entropy</span>
                      <span className="text-sm font-semibold">{result.metrics.entropy} bits</span>
                    </div>
                    <div className={`p-3 rounded-xl border ${subCardBg}`}>
                      <span className={`block ${mutedText}`}>Subdomain Depth</span>
                      <span className="text-sm font-semibold">{result.metrics.subdomains} level(s)</span>
                    </div>
                  </div>

                  {result.raw_features && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 font-mono text-xs pt-1">
                      {Object.entries(result.raw_features)
                        .filter(
                          ([key]) =>
                            !["url_length", "url_entropy", "subdomain_depth"].includes(key)
                        )
                        .map(([key, value]) => (
                          <div key={key} className={`p-2.5 rounded-lg border ${subCardBg}`}>
                            <span className={`block text-[11px] truncate ${mutedText}`} title={key}>
                              {key}
                            </span>
                            <span className="text-xs font-semibold mt-0.5 block">
                              {String(value)}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Recent Scans */}
        {history.length > 0 && (
          <div className={`no-print mt-12 pt-8 border-t ${darkMode ? "border-zinc-800/70" : "border-slate-200"}`}>
            <div className="flex items-center justify-between mb-4">
              <div className={`flex items-center gap-2 text-xs uppercase tracking-wider font-medium ${mutedText}`}>
                <History className="w-3.5 h-3.5" />
                Recently Checked Links (Saved Only On Your Device)
              </div>
              <button
                type="button"
                onClick={() => setHistory([])}
                className={`text-xs inline-flex items-center gap-1 cursor-pointer hover:underline ${mutedText}`}
              >
                <Trash2 className="w-3 h-3" /> Clear History
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {history.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleScan(item.normalized_url)}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between group cursor-pointer ${cardBg}`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="text-sm font-medium truncate">{item.domain}</div>
                    <div className={`text-xs mt-0.5 ${mutedText}`}>
                      {t.verdicts[item.verdict] || item.verdict} · {item.scanned_at}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-semibold ${
                        item.risk_level === "low"
                          ? "text-emerald-500"
                          : item.risk_level === "medium"
                          ? "text-amber-500"
                          : "text-red-500"
                      }`}
                    >
                      {Math.round(item.trust_score)}%
                    </span>
                    <ArrowUpRight className={`w-4 h-4 ${mutedText}`} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* AI Model Benchmarks & Confusion Matrix Modal */}
      {benchmarksOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-2xl rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
              darkMode ? "bg-zinc-900 border-zinc-700 text-zinc-100" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-zinc-700/30">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-500" />
                <h2 className="font-semibold text-base sm:text-lg">
                  AI Model Benchmark & Evaluation Metrics
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBenchmarksOpen(false)}
                className={`p-1.5 rounded-lg cursor-pointer ${subtleBtn}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5">
              {benchmarksLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-sm">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                  <span>Loading evaluation report...</span>
                </div>
              ) : benchmarksData?.benchmarks ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`px-3 py-1 rounded-full border ${subCardBg}`}>
                      Dataset Size: <strong>{benchmarksData.dataset_rows?.toLocaleString()} URLs</strong>
                    </span>
                    <span className="px-3 py-1 rounded-full border bg-emerald-500/15 border-emerald-500/30 text-emerald-400 font-semibold">
                      Active Model: {benchmarksData.winning_model}
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-zinc-700/40">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className={subCardBg}>
                        <tr>
                          <th className="p-3">Classifier</th>
                          <th className="p-3">Accuracy</th>
                          <th className="p-3">Precision</th>
                          <th className="p-3">Recall</th>
                          <th className="p-3">F1-Score</th>
                          <th className="p-3">ROC-AUC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-700/30">
                        {benchmarksData.benchmarks.filter((row)=> row.model=== "LightGBM Classifier").map((row, idx) => (
                          <tr
                            key={idx}
                            className={
                              row.model === benchmarksData.winning_model
                                ? darkMode
                                  ? "bg-indigo-500/10 font-semibold"
                                  : "bg-indigo-50 font-semibold"
                                : ""
                            }
                          >
                            <td className="p-3">{row.model}</td>
                            <td className="p-3">{row.accuracy}%</td>
                            <td className="p-3">{row.precision}%</td>
                            <td className="p-3">{row.recall}%</td>
                            <td className="p-3">{row.f1_score}%</td>
                            <td className="p-3">{row.roc_auc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {benchmarksData.confusion_matrix && (
                    <div>
                      <h3 className={`text-xs uppercase tracking-wider font-semibold mb-2.5 ${mutedText}`}>
                        Test Set Confusion Matrix ({benchmarksData.winning_model})
                      </h3>
                      <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
                          <span className="block text-[11px] opacity-80">True Phishing Caught</span>
                          <span className="text-lg font-bold">
                            {benchmarksData.confusion_matrix[0][0]}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10">
                          <span className="block text-[11px] opacity-80">Missed Phishing (False Safe)</span>
                          <span className="text-lg font-bold">
                            {benchmarksData.confusion_matrix[0][1]}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10">
                          <span className="block text-[11px] opacity-80">False Alarms on Safe Links</span>
                          <span className="text-lg font-bold">
                            {benchmarksData.confusion_matrix[1][0]}
                          </span>
                        </div>
                        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
                          <span className="block text-[11px] opacity-80">True Safe Links Verified</span>
                          <span className="text-lg font-bold">
                            {benchmarksData.confusion_matrix[1][1]}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm">
                  {benchmarksData?.message || benchmarksData?.error || "Run python train_model.py to generate metrics."}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Camera QR Code Scanner Modal */}
      {cameraOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
              darkMode ? "bg-zinc-900 border-zinc-700 text-zinc-100" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-700/30">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-indigo-500" />
                <h2 className="font-semibold text-base">Live QR Code Scanner</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))
                  }
                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border cursor-pointer ${subtleBtn}`}
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={closeCameraModal}
                  className={`p-1.5 rounded-lg cursor-pointer ${subtleBtn}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-4">
              {cameraError ? (
                <div
                  className={`p-4 rounded-xl border text-sm leading-relaxed ${
                    darkMode
                      ? "bg-red-500/10 border-red-500/30 text-red-200"
                      : "bg-red-50 border-red-200 text-red-800"
                  }`}
                >
                  {cameraError}
                </div>
              ) : (
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black border border-zinc-800">
                  <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-10">
                    <div className="relative w-full h-full border-2 border-indigo-400/70 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                      <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                      <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                      <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                      <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                    </div>
                  </div>
                </div>
              )}

              <canvas ref={canvasRef} className="hidden" />
              <p className={`text-xs text-center mt-3.5 leading-relaxed ${mutedText}`}>
                Point your camera at any QR code on a screen, poster, or package.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive "Spot the Fake" Mini-Quiz Modal */}
      {quizOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
              darkMode ? "bg-zinc-900 border-zinc-700 text-zinc-100" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-zinc-700/30">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-indigo-500" />
                <h2 className="font-semibold text-base sm:text-lg">Spot the Fake Link</h2>
              </div>
              <button
                type="button"
                onClick={() => setQuizOpen(false)}
                className={`p-1.5 rounded-lg cursor-pointer ${subtleBtn}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!quizFinished ? (
              <div className="mt-5 space-y-4">
                <div className={`text-xs font-medium uppercase tracking-wider ${mutedText}`}>
                  Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
                </div>
                <p className="text-base font-medium leading-relaxed">
                  {QUIZ_QUESTIONS[quizIndex].prompt}
                </p>

                <div className="space-y-2.5 pt-1">
                  {QUIZ_QUESTIONS[quizIndex].options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const showResult = selectedOption !== null;
                    let btnStyle = subCardBg;
                    if (showResult) {
                      if (opt.isSafe) {
                        btnStyle = darkMode
                          ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-200"
                          : "bg-emerald-50 border-emerald-400 text-emerald-900";
                      } else if (isPicked) {
                        btnStyle = darkMode
                          ? "bg-red-500/15 border-red-500/50 text-red-200"
                          : "bg-red-50 border-red-400 text-red-900";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleQuizAnswer(idx, opt.isSafe)}
                        className={`w-full p-3.5 rounded-xl border text-left font-mono text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-between gap-2 ${btnStyle}`}
                      >
                        <span className="break-all">{opt.text}</span>
                        {showResult && opt.isSafe && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        )}
                        {showResult && !opt.isSafe && isPicked && (
                          <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className={`p-4 rounded-xl border text-sm leading-relaxed ${subCardBg}`}>
                    {QUIZ_QUESTIONS[quizIndex].options[selectedOption].reason}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={selectedOption === null}
                    onClick={handleNextQuestion}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    {quizIndex + 1 === QUIZ_QUESTIONS.length ? "See My Score" : "Next Question"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 text-center space-y-4 py-4">
                <div className="text-4xl font-bold text-indigo-500">
                  {quizScore} / {QUIZ_QUESTIONS.length}
                </div>
                <p className="text-base font-medium">
                  {quizScore === QUIZ_QUESTIONS.length
                    ? "Sharp eyes! You spotted every scam trick."
                    : "Nice practice! Always check the root domain right before the first single slash."}
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetQuiz}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-medium cursor-pointer ${subtleBtn}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer"
                  >
                    Back to Scanner
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}