import T from './T.js';

/* From the current CV */
export const timeline = [
  { group: T('Ausbildung', 'Education', 'Eğitim'), items: [
    { when: T('seit Sep. 2022', 'since Sep. 2022', 'Eylül 2022’den beri'), what: T('Maschinenbau und Produktion, HAW Hamburg', 'Mechanical engineering and production, HAW Hamburg', 'Makine mühendisliği ve üretim, HAW Hamburg'), note: T('Digital Engineering, Schwerpunkt Robotik und angewandte KI. Abschluss voraussichtlich im Sommersemester 2027.', 'Digital engineering, focus on robotics and applied AI. Degree expected in summer 2027.', 'Dijital mühendislik, odak robotik ve uygulamalı YZ. Mezuniyet 2027 yazında bekleniyor.') },
    { when: T('2019 bis 2022', '2019 to 2022', '2019 ile 2022'), what: T('Abitur, Wirtschaftsgymnasium St. Pauli', 'Abitur (A levels), Wirtschaftsgymnasium St. Pauli', 'Abitur, Wirtschaftsgymnasium St. Pauli') },
  ] },
  { group: T('Technische Praxis', 'Engineering practice', 'Teknik deneyim'), items: [
    { when: T('laufend', 'ongoing', 'devam ediyor'), what: T('CYO Customs, eigene Folierwerkstatt', 'CYO Customs, own vehicle wrapping workshop', 'CYO Customs, kendi kaplama atölyem'), slug: 'cyo-customs' },
    { when: T('Aug. bis Sep. 2025', 'Aug. to Sep. 2025', 'Ağustos, Eylül 2025'), what: T('Praktikum QS und CNC, Pleuger Industries', 'QA and CNC internship, Pleuger Industries', 'Kalite güvence ve CNC stajı, Pleuger Industries') },
    { when: T('Juli bis Aug. 2025', 'July to Aug. 2025', 'Temmuz, Ağustos 2025'), what: T('Praktikum Kfz-Werkstatt, All about Cars', 'Car workshop internship, All about Cars', 'Oto servis stajı, All about Cars') },
    {
      when: T('Okt. 2023 bis Okt. 2024', 'Oct. 2023 to Oct. 2024', 'Ekim 2023, Ekim 2024'),
      what: T('Werkstudent Projektmanagement, Autoliv', 'Working student, project management, Autoliv', 'Proje yönetiminde çalışan öğrenci, Autoliv'),
      note: T(
        'Standort Elmshorn. Entwicklungsprojekte für Airbags, Gurte und Lenkräder begleitet, Versuche und Kennzahlen ausgewertet, an Prüfvorrichtungen, Musterteilen und Prototypen mitgearbeitet.',
        'Based in Elmshorn. Supported development projects for airbags, seat belts and steering wheels, evaluated tests and project figures, worked on test fixtures, sample parts and prototypes.',
        'Elmshorn’da. Hava yastığı, emniyet kemeri ve direksiyon geliştirme projelerini destekledim, testleri ve proje verilerini değerlendirdim, test düzenekleri, numune parçalar ve prototipler üzerinde çalıştım.'
      ),
    },
    { when: T('Juli bis Aug. 2021', 'July to Aug. 2021', 'Temmuz, Ağustos 2021'), what: T('Praktikum Produktion, Autoliv', 'Production internship, Autoliv', 'Üretim stajı, Autoliv') },
    { when: T('2020', '2020'), what: T('Praktikum Architekturgarage Candan', 'Internship at Architekturgarage Candan', 'Architekturgarage Candan stajı') },
  ] },
  { group: T('Weitere Tätigkeiten', 'Further work', 'Diğer işler'), items: [
    { when: T('Feb. 2025 bis Jan. 2026', 'Feb. 2025 to Jan. 2026', 'Şubat 2025, Ocak 2026'), what: T('Interface Studios, freier Webentwickler', 'Interface Studios, self-employed web developer', 'Interface Studios, serbest web geliştirici'), slug: 'website' },
    { when: T('Aug. 2024 bis Aug. 2025', 'Aug. 2024 to Aug. 2025', 'Ağustos 2024, Ağustos 2025'), what: T('Miles Mobility', 'Miles Mobility') },
    { when: T('Juli bis Sep. 2024', 'July to Sep. 2024', 'Temmuz, Eylül 2024'), what: T('Social Media, TES', 'Social media, TES', 'Sosyal medya, TES') },
    { when: T('Apr. 2022 bis Jan. 2023', 'Apr. 2022 to Jan. 2023', 'Nisan 2022, Ocak 2023'), what: T('Hamburg Messe', 'Hamburg Messe') },
    { when: T('2026', '2026'), what: T('Jury der World Robot Olympiad', 'World Robot Olympiad jury', 'World Robot Olympiad jürisi'), note: T('Kategorie Future Engineers', 'Future Engineers category', 'Future Engineers kategorisi') },
  ] },
];

export const skills = [
  { id: 'auto', name: T('Automatisierung', 'Automation', 'Otomasyon'), tools: ['SPS nach IEC 61131-3', 'PC WORX', 'Siemens S7', 'PID-Regelung', 'MATLAB / Simulink', 'LabVIEW'], proof: ['regelungstechnik', 'sps-drehzahlregelung', 'antriebsregelung-simulink'] },
  { id: 'design', name: T('Konstruktion und Fertigung', 'Design and manufacturing', 'Tasarım ve imalat'), tools: ['Creo', 'Windchill', 'CNC', 'SINUMERIK', 'Technische Zeichnung', '3D-Druck'], proof: ['mehrspindelbohrkopf', 'cnc-fertigung', 'cyo-rack-mount'] },
  { id: 'ai', name: T('Robotik und KI', 'Robotics and AI', 'Robotik ve YZ'), tools: ['Mobile Robotik', 'LiDAR', 'MQTT', 'Vision-Language-Modelle', 'Ollama', 'Maschinelles Lernen'], proof: ['autonome-navigation', 'ki-klausurkorrektur', 'llm-sicherheit'] },
  { id: 'code', name: T('Software und Daten', 'Software and data', 'Yazılım ve veri'), tools: ['Python', 'MATLAB', 'Arduino', 'Raspberry Pi', 'React', 'Zeitreihenanalyse'], proof: ['raspberry-pi-q-learning', 'strompreisprognose', 'website'] },
];

/* German tool names that need an English version */
const TOOL_EN = {
  'SPS nach IEC 61131-3': 'PLC to IEC 61131-3',
  'PID-Regelung': 'PID control',
  'Technische Zeichnung': 'Technical drawing',
  'Technisches Zeichnen': 'Technical drawing',
  '3D-Druck': '3D printing',
  'Mobile Robotik': 'Mobile robotics',
  'Vision-Language-Modelle': 'Vision-language models',
  'Maschinelles Lernen': 'Machine learning',
  Zeitreihenanalyse: 'Time series analysis',
  Zeitreihen: 'Time series',
  Datenschutz: 'Data protection',
  Blindkodierung: 'Blind coding',
  Karosserie: 'Bodywork',
  Schweißen: 'Welding',
  Bremsen: 'Brakes',
  Diagnose: 'Diagnostics',
  Zustandsraum: 'State space',
  'Morphologischer Kasten': 'Morphological box',
  Galeriemethode: 'Gallery method',
  Kraftnachweis: 'Force verification',
  Passungen: 'Fits',
  ZfP: 'Non-destructive testing',
  FUP: 'FBD',
  FKB: 'Free-body diagrams',
  Wellenauslegung: 'Shaft design',
  Lagerung: 'Bearings',
  Evaluationsdesign: 'Evaluation design',
  'LLM-Agenten': 'LLM agents',
  Folierung: 'Wrapping',
  Kalkulation: 'Costing',
};
export const toolName = (tool, language) => (language === 'de' ? tool : TOOL_EN[tool] ?? tool);

export const certificates = [
  { name: T('SINUMERIK Fräsen, DIN/ISO', 'SINUMERIK milling, DIN/ISO'), by: 'Siemens', info: T('40 Unterrichtseinheiten', '40 teaching units', '40 ders saati') },
  { name: T('SINUMERIK Drehen, DIN/ISO', 'SINUMERIK turning, DIN/ISO'), by: 'Siemens', info: T('40 Unterrichtseinheiten', '40 teaching units', '40 ders saati') },
  { name: T('Drehen mit ShopTurn', 'Turning with ShopTurn'), by: 'Siemens', info: T('24 Unterrichtseinheiten', '24 teaching units', '24 ders saati') },
  { name: T('Fräsen mit ShopMill', 'Milling with ShopMill'), by: 'Siemens', info: T('24 Unterrichtseinheiten', '24 teaching units', '24 ders saati') },
  { name: T('Forschungsethik und Datenschutz', 'Research ethics and data protection', 'Araştırma etiği ve veri koruma'), by: 'CITI Program', info: T('vier Kurse, November 2026', 'four courses, November 2026', 'dört kurs, Kasım 2026') },
];

export const languagesSpoken = T('Deutsch, Englisch, Türkisch, Französisch', 'German, English, Turkish, French', 'Almanca, İngilizce, Türkçe, Fransızca');
