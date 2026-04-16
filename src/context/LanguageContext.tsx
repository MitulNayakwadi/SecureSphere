import React, { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'en' | 'hi';

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

export const translations: Translations = {
  en: {
    home: "Home",
    scanMessage: "Scan Message",
    qrValidator: "QR Validator",
    audioDetector: "Audio Detector",
    doctorVerify: "Doctor Verify",
    reportScam: "Report Scam",
    startScanning: "Start Scanning →",
    reportA: "Report a Scam",
    liveReports: "Live Scam Reports",
    scanNow: "Scan Now →",
    heroTitle: "One fake call wiped out a family's savings.",
    heroSub: "We're building what stops the next one.",
    stats1: "900M+ Internet Users at Risk",
    stats2: "4 Protection Tools",
    stats3: "Real-time Detection",
    phishingTitle: "Phishing Scanner",
    phishingDesc: "Detect scam SMS and messages in Hindi, Telugu, Tamil and more",
    qrTitle: "QR Validator",
    qrDesc: "Verify UPI QR codes before paying. Catch swapped merchant codes.",
    audioTitle: "Audio Detector",
    audioDesc: "Record or upload a suspicious call. AI analyzes for voice scams.",
    doctorTitle: "Doctor Verify",
    doctorDesc: "Check if a doctor is real and registered with Indian councils.",
    emergencyTitle: "Cybercrime Emergency Help",
    emergencySub: "National Cybercrime Helpline",
    emergencyNote: "Available 24/7 · Free call · All India",
  },
  hi: {
    home: "होम",
    scanMessage: "संदेश स्कैन करें",
    qrValidator: "QR जांचें",
    audioDetector: "ऑडियो डिटेक्टर",
    doctorVerify: "डॉक्टर जांचें",
    reportScam: "स्कैम रिपोर्ट करें",
    startScanning: "स्कैन शुरू करें →",
    reportA: "स्कैम रिपोर्ट करें",
    liveReports: "लाइव स्कैम रिपोर्ट",
    scanNow: "अभी स्कैन करें →",
    heroTitle: "एक फर्जी कॉल ने एक परिवार की पूरी बचत खत्म कर दी।",
    heroSub: "हम वह बना रहे हैं जो अगले को रोकता है।",
    stats1: "900M+ इंटरनेट उपयोगकर्ता जोखिम में",
    stats2: "4 सुरक्षा उपकरण",
    stats3: "रियल-टाइम डिटेक्शन",
    phishingTitle: "फ़िशिंग स्कैनर",
    phishingDesc: "हिंदी, तेलुगु, तमिल और अन्य भाषाओं में स्कैम SMS और संदेशों का पता लगाएं",
    qrTitle: "QR वैलिडेटर",
    qrDesc: "भुगतान करने से पहले UPI QR कोड सत्यापित करें। बदले हुए मर्चेंट कोड पकड़ें।",
    audioTitle: "ऑडियो डिटेक्टर",
    audioDesc: "संदिग्ध कॉल रिकॉर्ड या अपलोड करें। AI वॉयस स्कैम का विश्लेषण करता है।",
    doctorTitle: "डॉक्टर सत्यापन",
    doctorDesc: "जांचें कि क्या डॉक्टर वास्तविक है और भारतीय परिषदों के साथ पंजीकृत है।",
    emergencyTitle: "साइबर अपराध आपातकालीन सहायता",
    emergencySub: "राष्ट्रीय साइबर अपराध हेल्पलाइन",
    emergencyNote: "24/7 उपलब्ध · मुफ्त कॉल · पूरे भारत में",
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  const t = (key: string) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
