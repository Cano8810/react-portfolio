import T from './T.js';

/* Index of all case studies. The long texts live in caseContent.js and load on demand. */

export const groups = [
  { id: 'robotik', name: T('Robotik und KI', 'Robotics and AI', 'Robotik ve YZ') },
  { id: 'automation', name: T('Automatisierung', 'Automation', 'Otomasyon') },
  { id: 'konstruktion', name: T('Konstruktion und Fertigung', 'Design and manufacturing', 'Tasarım ve imalat') },
  { id: 'daten', name: T('Daten und Messtechnik', 'Data and measurement', 'Veri ve ölçüm') },
  { id: 'eigen', name: T('Eigene Projekte', 'Own projects', 'Kendi projelerim') },
];

export const cases = [
  {
    slug: 'autonome-navigation',
    group: 'robotik',
    when: T('SoSe 2026', 'Summer 2026'),
    title: T('Autonome Navigation eines mobilen Roboters', 'Autonomous navigation of a mobile robot', 'Mobil robotun otonom navigasyonu'),
    teaser: T(
      'Ein TurtleBot fährt seine Zielpose selbst an. Die Karte dazu stammt aus zehn eigenen LiDAR-Scans.',
      'A TurtleBot drives to its target pose by itself. The map behind it comes from ten of our own LiDAR scans.',
      'Bir TurtleBot hedef konumuna kendi başına gidiyor. Haritası on kendi LiDAR taramamızdan oluşuyor.'
    ),
    cover: 'ams_field',
    tools: ['Python', 'LiDAR', 'MQTT', 'ArUco', 'OpenCR'],
    lab: true,
  },
  {
    slug: 'mehrspindelbohrkopf',
    group: 'konstruktion',
    when: T('WiSe 2026/27', 'Winter 2026/27'),
    running: true,
    title: T('Mehrspindelbohrkopf mit vier Spindeln', 'Four-spindle drill head', 'Dört milli matkap başlığı'),
    teaser: T(
      'Ein Antrieb, vier Bohrungen gleichzeitig: von der Anforderungsliste bis zur Baugruppenzeichnung.',
      'One drive, four holes at once: from the requirements list to the assembly drawing.',
      'Tek tahrik, aynı anda dört delik: gereksinim listesinden montaj resmine.'
    ),
    cover: 'kb_render',
    tools: ['Creo', 'FKB', 'Wellenauslegung', 'Lagerung'],
    lab: true,
  },
  {
    slug: 'cnc-fertigung',
    group: 'konstruktion',
    when: T('SoSe 2024 und Oktober 2026', 'Summer 2024 and October 2026'),
    title: T('Von der Zeichnung zum vermessenen Frästeil', 'From drawing to measured milled part', 'Çizimden ölçülmüş freze parçasına'),
    teaser: T(
      'CAD, NC-Programm, Fräsen und Koordinatenmessung. Sechs von acht Prüfmerkmalen lagen in der Toleranz.',
      'CAD, NC program, milling and coordinate measurement. Six of eight inspected features were within tolerance.',
      'CAD, NC programı, frezeleme ve koordinat ölçümü. Sekiz özellikten altısı tolerans içindeydi.'
    ),
    cover: 'spinner',
    tools: ['Creo', 'SinuTrain', 'SINUMERIK', 'CALYPSO'],
    lab: true,
  },
  {
    slug: 'ki-klausurkorrektur',
    group: 'robotik',
    when: T('2026', '2026'),
    title: T('Lokale KI für die Klausurkorrektur', 'Local AI for exam grading', 'Sınav değerlendirmesi için yerel YZ'),
    teaser: T(
      'Studienarbeit, Note 1,0: Welche KI-Modelle lesen Handschrift und Formeln, ohne dass Prüfungen das Haus verlassen?',
      'Student research project, grade 1.0: which AI models read handwriting and formulas without exams leaving the building?',
      'Araştırma projesi, not 1,0: Hangi modeller sınavlar kurumdan çıkmadan el yazısını ve formülleri okuyabilir?'
    ),
    cover: 'sa2',
    light: true,
    tools: ['Qwen3-VL', 'Ollama', 'vLLM', 'Evaluationsdesign'],
  },
  {
    slug: 'tars',
    group: 'eigen',
    when: T('Februar 2026', 'February 2026'),
    title: T('TARS, ein Gedächtnis für KI-Agenten', 'TARS, a memory for AI agents', 'TARS, YZ ajanları için bir hafıza'),
    teaser: T(
      'Rund 215 verknüpfte Notizen als externes Gedächtnis. Die geschätzten Kosten pro Nachricht sanken um etwa 82 %.',
      'About 215 linked notes as external memory. The estimated cost per message fell by roughly 82%.',
      'Harici hafıza olarak yaklaşık 215 bağlantılı not. Mesaj başına tahmini maliyet yaklaşık %82 düştü.'
    ),
    cover: 'tars_c',
    tools: ['Obsidian', 'OpenClaw', 'WSL2', 'LLM-Agenten'],
    lab: true,
  },
  {
    slug: 'cyo-customs',
    group: 'eigen',
    when: T('laufend', 'ongoing'),
    running: true,
    title: T('CYO Customs, meine Folierwerkstatt', 'CYO Customs, my vehicle wrapping workshop', 'CYO Customs, araç kaplama atölyem'),
    teaser: T(
      'Vollfolierung, Lackschutz, Tönung und Beschriftung in eigener Werkstatt in Elmshorn.',
      'Full wraps, paint protection, tinting and lettering in my own workshop in Elmshorn.',
      'Elmshorn’daki kendi atölyemde komple kaplama, boya koruma, cam filmi ve yazılama.'
    ),
    cover: 'cyo_front',
    tools: ['Folierung', 'PPF', 'Kalkulation', '3D-Druck'],
  },
  {
    slug: 'regelungstechnik',
    group: 'automation',
    when: T('WiSe 2026/27', 'Winter 2026/27'),
    title: T('Regler entwerfen, messen, begrenzen', 'Designing, measuring and limiting controllers', 'Kontrolör tasarımı, ölçümü ve sınırlaması'),
    teaser: T(
      'Sechs Versuche vom RC-Glied bis zum PID auf dem Arduino Due, inklusive Anti-Windup.',
      'Six experiments from RC networks to a PID on an Arduino Due, including anti-windup.',
      'RC devresinden Arduino Due üzerindeki PID’ye altı deney, anti-windup dahil.'
    ),
    cover: 'msr_ni',
    tools: ['Simulink', 'LabVIEW', 'Arduino Due', 'Siemens S7'],
    lab: true,
  },
  {
    slug: 'sps-drehzahlregelung',
    group: 'automation',
    when: T('WiSe 2026/27', 'Winter 2026/27'),
    running: true,
    title: T('SPS-Programmierung für eine Motorregelstrecke', 'PLC programming for a motor test rig', 'Motor düzeneği için PLC programlama'),
    teaser: T(
      'Phoenix-Contact-Steuerung in Funktionsbausteinsprache. Der Analogeingang ist mit elf Messpunkten kalibriert.',
      'A Phoenix Contact controller in function block diagram. The analog input is calibrated with eleven points.',
      'Fonksiyon blok diyagramıyla Phoenix Contact PLC. Analog giriş on bir ölçüm noktasıyla kalibre edildi.'
    ),
    cover: 'amt_setup',
    tools: ['PC WORX', 'IEC 61131-3', 'FUP', 'ILC 130 ETH'],
    lab: true,
  },
  {
    slug: 'sepsis-frueherkennung',
    group: 'robotik',
    when: T('WiSe 2026/27', 'Winter 2026/27'),
    running: true,
    title: T('Sepsis-Früherkennung auf Intensivstationen', 'Early detection of sepsis in intensive care', 'Yoğun bakımda sepsisin erken tespiti'),
    teaser: T(
      'Internationales Teamprojekt: maschinelles Lernen auf rund 63.000 Intensivaufenthalten.',
      'International team project: machine learning on about 63,000 intensive care stays.',
      'Uluslararası ekip projesi: yaklaşık 63.000 yoğun bakım yatışı üzerinde makine öğrenmesi.'
    ),
    cover: null,
    tools: ['Python', 'MIMIC', 'Zeitreihen', 'Datenschutz'],
    lab: true,
  },
  {
    slug: 'llm-sicherheit',
    group: 'robotik',
    when: T('SoSe 2026', 'Summer 2026'),
    title: T('Wie leicht lässt sich ein Sprachmodell austricksen?', 'How easily is a language model tricked?', 'Bir dil modeli ne kadar kolay kandırılır?'),
    teaser: T(
      'Acht Angriffsziele, 75 Modellaufrufe und eine ehrliche Auswertung mit ihren Grenzen. Note 1,3.',
      'Eight attack targets, 75 model calls and an evaluation that states its limits. Grade 1.3.',
      'Sekiz saldırı hedefi, 75 model çağrısı ve sınırlarını belirten bir değerlendirme. Not 1,3.'
    ),
    cover: 'aki_matrix',
    light: true,
    tools: ['llama3.2:3b', 'Ollama', 'Blindkodierung'],
    lab: true,
  },
  {
    slug: 'w124',
    group: 'eigen',
    when: T('Privatprojekt', 'Private project'),
    title: T('Mercedes W124, zurück auf die Straße', 'Mercedes W124, back on the road', 'Mercedes W124 yeniden yolda'),
    teaser: T(
      'Bremsen, Rost, Wasserschaden, Schweißarbeiten und ein kompletter Service, überwiegend in Eigenarbeit.',
      'Brakes, rust, water damage, welding and a full service, most of it done by myself.',
      'Frenler, pas, su hasarı, kaynak ve tam bakım; büyük bölümü kendi emeğimle.'
    ),
    cover: 'w124_lift',
    tools: ['Karosserie', 'Schweißen', 'Bremsen', 'Diagnose'],
  },
  {
    slug: 'cyo-rack-mount',
    group: 'eigen',
    when: T('laufend', 'ongoing'),
    running: true,
    title: T('CYO Rack Mount, Wandhalter für Folienrollen', 'CYO Rack Mount, a wall rack for film rolls', 'CYO Rack Mount, folyo ruloları için duvar rafı'),
    teaser: T(
      'Ein Werkstattproblem, selbst konstruiert und auf kurze Druckzeit ausgelegt.',
      'A workshop problem, solved with my own design tuned for short print times.',
      'Atölyedeki bir soruna, kısa baskı süresi için optimize edilmiş kendi tasarımım.'
    ),
    cover: 'rack_cad',
    tools: ['CAD', 'Bambu Lab X2D', 'PETG'],
    lab: true,
  },
  {
    slug: 'raspberry-pi-q-learning',
    group: 'robotik',
    when: T('WiSe 2025/26', 'Winter 2025/26'),
    title: T('Q-Learning löst die Türme von Hanoi', 'Q-learning solves the Towers of Hanoi', 'Q-learning Hanoi Kulelerini çözüyor'),
    teaser: T(
      'Ein Agent lernt ohne Lösungsweg. Teil zwei schickt Messwerte vom Raspberry Pi per MQTT ins Dashboard.',
      'An agent learns without being shown a solution. Part two sends Raspberry Pi readings to a dashboard via MQTT.',
      'Bir ajan çözüm gösterilmeden öğreniyor. İkinci bölüm Raspberry Pi verilerini MQTT ile panoya taşıyor.'
    ),
    cover: 'som_p1',
    tools: ['Python', 'Q-Learning', 'Raspberry Pi', 'MQTT'],
    lab: true,
  },
  {
    slug: 'antriebsregelung-simulink',
    group: 'automation',
    when: T('WiSe 2026/27', 'Winter 2026/27'),
    title: T('Antriebsregelung und Schwinger in Simulink', 'Drive control and oscillators in Simulink', 'Simulink’te sürücü kontrolü ve titreşim'),
    teaser: T(
      'Kaskadenregelung einer Gleichstrommaschine und die Frage, wann eine Simulation numerisch lügt.',
      'Cascade control of a DC machine, and the question of when a simulation is numerically wrong.',
      'Bir DC makinesinin kaskad kontrolü ve bir simülasyonun ne zaman sayısal olarak yanıldığı sorusu.'
    ),
    cover: 'mtron_simulink',
    light: true,
    tools: ['Simulink', 'Zustandsraum', 'Bode'],
    lab: true,
  },
  {
    slug: 'waschmaschine-schwingungsanalyse',
    group: 'daten',
    when: T('WiSe 2025/26', 'Winter 2025/26'),
    title: T('Was eine Waschmaschine über ihre Drehzahl verrät', 'What a washing machine reveals about its speed', 'Bir çamaşır makinesi devrini nasıl ele verir'),
    teaser: T(
      'Smartphone-Messung und FFT in MATLAB: 1.406 statt der eingestellten 1.400 Umdrehungen pro Minute.',
      'A smartphone recording and an FFT in MATLAB: 1,406 instead of the selected 1,400 revolutions per minute.',
      'Telefonla ölçüm ve MATLAB’da FFT: ayarlanan 1.400 yerine 1.406 devir/dakika.'
    ),
    cover: null,
    tools: ['MATLAB', 'FFT', 'Phyphox'],
    lab: true,
  },
  {
    slug: 'strompreisprognose',
    group: 'daten',
    when: T('SoSe 2025', 'Summer 2025'),
    title: T('Strompreise vorhersagen mit 35.083 Stundenwerten', 'Forecasting power prices from 35,083 hourly values', '35.083 saatlik veriyle elektrik fiyatı tahmini'),
    teaser: T(
      'Zeitreihenmodelle, acht Klassifikatoren und ein Strukturbruch im Jahr 2021. Note 1,3.',
      'Time series models, eight classifiers and a structural break in 2021. Grade 1.3.',
      'Zaman serisi modelleri, sekiz sınıflandırıcı ve 2021’de bir yapısal kırılma. Not 1,3.'
    ),
    cover: null,
    tools: ['Python', 'ARIMA', 'Random Forest', 'K-Means'],
    lab: true,
  },
  {
    slug: 'mauersteinspalter',
    group: 'konstruktion',
    when: T('SoSe 2026', 'Summer 2026'),
    title: T('Mauersteinspalter, methodisch entwickelt', 'Developing a brick splitter by method', 'Yöntemli geliştirilen tuğla ayırıcı'),
    teaser: T(
      'Vom morphologischen Kasten zur bewerteten Lösung. Meine Variante Spaltstempel kam auf Platz zwei.',
      'From the morphological box to a rated solution. My splitting-punch variant came second.',
      'Morfolojik kutudan puanlanmış çözüme. Ayırma zımbası varyantım ikinci oldu.'
    ),
    cover: 'p_mpe2',
    light: true,
    tools: ['Morphologischer Kasten', 'Galeriemethode', 'Kraftnachweis'],
  },
  {
    slug: 'bohrvorrichtung-passfeder',
    group: 'konstruktion',
    when: T('SoSe 2025', 'Summer 2025'),
    title: T('Bohrvorrichtung und Laufkatzenwelle', 'Drill jig and trolley shaft', 'Delme aparatı ve araba mili'),
    teaser: T(
      'Normgerecht von Hand gezeichnet: Klappe, Bohrbuchsen, Passungen und Passfederverbindung.',
      'Drawn by hand to standard: hinged plate, drill bushings, fits and a keyed connection.',
      'Standartlara uygun elle çizim: kapak, delme burçları, geçmeler ve kama bağlantısı.'
    ),
    cover: 'kona_ab',
    light: true,
    tools: ['Technisches Zeichnen', 'Passungen', 'DIN 6885'],
  },
  {
    slug: 'werkstoffpruefung',
    group: 'konstruktion',
    when: T('SoSe 2024', 'Summer 2024'),
    title: T('Werkstoffe prüfen, zerstörend und zerstörungsfrei', 'Testing materials, destructive and non-destructive', 'Tahribatlı ve tahribatsız malzeme muayenesi'),
    teaser: T(
      'Zugversuch, Härte, Magnetpulver, Röntgen und Ultraschall im Labor.',
      'Tensile test, hardness, magnetic particle, X-ray and ultrasonic testing in the lab.',
      'Laboratuvarda çekme deneyi, sertlik, manyetik parçacık, röntgen ve ultrason.'
    ),
    cover: 'wsk_b',
    tools: ['Brinell', 'Vickers', 'Rockwell', 'ZfP'],
  },
  {
    slug: 'website',
    group: 'eigen',
    when: T('2026', '2026'),
    title: T('Diese Website', 'This website', 'Bu web sitesi'),
    teaser: T(
      'Echtzeit-3D im Browser, das trotzdem flüssig läuft: beim Scrollen im Mittel 106 statt 37 Bilder pro Sekunde.',
      'Real-time 3D in the browser that still runs smoothly: 106 instead of 37 frames per second on average while scrolling.',
      'Tarayıcıda akıcı çalışan gerçek zamanlı 3B: kaydırırken saniyede 37 yerine ortalama 106 kare.'
    ),
    cover: 'ams_render',
    tools: ['React', 'Three.js', 'GSAP', 'Vite'],
    lab: true,
  },
];

export const featured = ['cyo-customs', 'cnc-fertigung', 'ki-klausurkorrektur', 'tars', 'regelungstechnik'];

export const findCase = (slug) => cases.find((item) => item.slug === slug);
