import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* [de, en, tr] */
const strings = {
  home: ['Start', 'Home', 'Ana sayfa'],
  about: ['Über mich', 'About', 'Hakkımda'],
  work: ['Projekte', 'Projects', 'Projeler'],
  lab: ['Labor', 'Lab', 'Laboratuvar'],
  studies: ['Studium', 'Studies', 'Eğitim'],
  profile: ['Werdegang', 'Background', 'Özgeçmiş'],
  vault: ['Privat', 'Private', 'Özel'],
  contact: ['Kontakt', 'Contact', 'İletişim'],
  settings: ['Einstellungen', 'Settings', 'Ayarlar'],
  lightMode: ['Hell', 'Light', 'Açık'],
  darkMode: ['Dunkel', 'Dark', 'Koyu'],
  toggleMenu: ['Menü öffnen oder schließen', 'Open or close menu', 'Menüyü aç veya kapat'],
  readCase: ['Fallstudie lesen', 'Read case study', 'Vaka çalışmasını oku'],
  role: [
    'Can Yildiz, Maschinenbaustudent mit Schwerpunkt Robotik und KI. Ich konstruiere, messe, programmiere und dokumentiere.',
    'Can Yildiz, mechanical engineering student focused on robotics and AI. I design, measure, program and document.',
    'Can Yildiz, robotik ve yapay zekâya odaklanan makine mühendisliği öğrencisi. Tasarlıyor, ölçüyor, programlıyor ve belgeliyorum.',
  ],
  viewCases: ['Projekte ansehen', 'View projects', 'Projeleri gör'],
  available: ['Offen für Werkstudentenstellen', 'Open to working student jobs', 'Çalışan öğrenci işine açık'],
  downloadPortfolio: ['Portfolio als PDF', 'Portfolio as PDF', 'Portfolyo PDF'],
  downloadCv: ['Lebenslauf als PDF', 'CV as PDF', 'Özgeçmiş PDF'],
  studiesIntroTitle: ['Studium', 'Studies', 'Eğitim'],
  basedIn: ['Standort', 'Based in', 'Konum'],
  contactTitle: ['Kontakt aufnehmen', 'Get in touch', 'İletişime geçin'],
  contactSubtitle: [
    'Ich suche eine Werkstudentenstelle in Automobil- oder Luftfahrttechnik. Schreiben Sie mir, ich antworte persönlich.',
    'I am looking for a working student position in automotive or aerospace engineering. Write to me and I will reply personally.',
    'Otomotiv veya havacılık alanında çalışan öğrenci pozisyonu arıyorum. Bana yazın, kişisel olarak yanıtlarım.',
  ],
  inquiryJob: ['Stelle', 'Position', 'Pozisyon'],
  inquiryProject: ['Projekt', 'Project', 'Proje'],
  inquiryOther: ['Anderes', 'Other', 'Diğer'],
  inquiryLabel: ['Worum geht es?', 'What is it about?', 'Konu nedir?'],
  nameLabel: ['Name', 'Name', 'Ad'],
  emailLabel: ['E-Mail', 'Email', 'E-posta'],
  phoneLabel: ['Telefon', 'Phone', 'Telefon'],
  messageLabel: ['Nachricht', 'Message', 'Mesaj'],
  namePlaceholder: ['Ihr Name', 'Your name', 'Adınız'],
  emailPlaceholder: ['name@firma.de', 'name@company.com', 'ad@sirket.com'],
  messagePlaceholder: ['Ihre Nachricht', 'Your message', 'Mesajınız'],
  sendMessage: ['Nachricht senden', 'Send message', 'Mesaj gönder'],
  sending: ['Wird gesendet...', 'Sending...', 'Gönderiliyor...'],
  messageSent: ['Danke, die Nachricht ist angekommen.', 'Thank you, your message has arrived.', 'Teşekkürler, mesajınız ulaştı.'],
  messageError: [
    'Das hat nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie direkt per E-Mail.',
    'That did not work. Please try again or write an email directly.',
    'Gönderilemedi. Lütfen tekrar deneyin veya doğrudan e-posta yazın.',
  ],
};

const ORDER = { de: 0, en: 1, tr: 2 };

const languages = [
  { code: 'de', name: 'Deutsch' },
  { code: 'en', name: 'English' },
  { code: 'tr', name: 'Türkçe' },
];

const LanguageContext = createContext();

/* Content written as T(de, en, tr). Long texts without a Turkish version fall back to English. */
export const pick = (value, language) => {
  if (value == null || typeof value !== 'object' || !('de' in value)) return value;
  return value[language] ?? (language === 'de' ? value.de : value.en) ?? value.de;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('language') || navigator.language.split('-')[0];
    return saved in ORDER ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('language', language);
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback((key) => strings[key]?.[ORDER[language]] ?? key, [language]);
  const l = useCallback((value) => pick(value, language), [language]);
  const changeLanguage = useCallback((code) => {
    if (code in ORDER) setLanguage(code);
  }, []);

  const value = useMemo(
    () => ({ language, changeLanguage, t, l, languages }),
    [language, changeLanguage, t, l]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
