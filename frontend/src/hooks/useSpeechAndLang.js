import { useState, useEffect } from "react";

export const UI_COPY = {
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
    verifiedBrand: "Verified Top Domain",
    standardDomain: "Standard Domain",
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
    verifiedBrand: "प्रमाणित लोकप्रिय डोमेन",
    standardDomain: "सामान्य डोमेन",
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

export function useSpeechAndLang() {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("urlens_lang") || "en";
    } catch {
      return "en";
    }
  });
  const [isSpeaking, setIsSpeaking] = useState(false);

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

  const stopSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const toggleLanguage = () => {
    stopSpeech();
    setLang((prev) => (prev === "en" ? "hi" : "en"));
  };

  const speakResult = (result) => {
    if (!result || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const t = UI_COPY[lang] || UI_COPY.en;
    window.speechSynthesis.cancel();
    const localizedVerdict = t.verdicts[result.verdict] || result.verdict;
    const localizedTip = t.actionTips[result.risk_level] || result.action_tip;
    const message =
      lang === "hi"
        ? `${localizedVerdict}। सुरक्षा स्कोर ${Math.round(result.trust_score)} प्रतिशत है। असली वेबसाइट मालिक ${result.parts.domain} है। ${localizedTip}`
        : `${localizedVerdict}. Safety score is ${Math.round(result.trust_score)} percent. ${result.summary} ${result.owner_note} What you should do: ${localizedTip}`;

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return {
    lang,
    t: UI_COPY[lang] || UI_COPY.en,
    isSpeaking,
    toggleLanguage,
    stopSpeech,
    speakResult,
  };
}