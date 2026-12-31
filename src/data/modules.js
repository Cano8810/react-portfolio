import T from './T.js';

/* All courses, grouped by subject. `slug` links to the case study. */
const m = (name, text, slug) => ({ name, text, slug });

export const subjects = [
  {
    id: 'konstruktion',
    name: T('Konstruktion', 'Engineering design', 'Tasarım'),
    image: 'kb_render',
    modules: [
      m(T('Konstruktion B', 'Engineering design B'), T('Mehrspindelbohrkopf mit Wellen, Lagern, Zahnrädern und CAD-Baugruppe', 'Four-spindle drill head with shafts, bearings, gears and CAD assembly'), 'mehrspindelbohrkopf'),
      m(T('Methodische Produktentwicklung', 'Methodical product development'), T('Mauersteinspalter vom morphologischen Kasten bis zum Kraftnachweis', 'Brick splitter from morphological box to force verification'), 'mauersteinspalter'),
      m(T('Konstruktion A', 'Engineering design A'), T('Bohrvorrichtung und Passfederverbindung, berechnet und gezeichnet', 'Drill jig and feather key connection, calculated and drawn'), 'bohrvorrichtung-passfeder'),
      m(T('Maschinenzeichnen und CAD', 'Technical drawing and CAD'), T('Zeichnungen in Creo mit Toleranzen und Passungen', 'Drawings in Creo with tolerances and fits')),
      m(T('Technische Schwingungslehre', 'Mechanical vibrations'), T('Systeme mit ein bis vier Freiheitsgraden, Eigenformen und modale Dämpfung', 'Systems with one to four degrees of freedom, mode shapes and modal damping')),
      m(T('Strömungslehre', 'Fluid mechanics'), T('Strömungslabore, unter anderem Sichtbarmachung der Rohrströmung', 'Fluid labs, including visualisation of pipe flow')),
    ],
  },
  {
    id: 'fertigung',
    name: T('Fertigung', 'Manufacturing', 'İmalat'),
    image: 'spinner',
    modules: [
      m(T('Fertigungstechnik', 'Manufacturing technology'), T('Zehn Verfahren im Labor, darunter Fräsen, Drehen, Erodieren und Messtechnik', 'Ten processes in the lab, including milling, turning, EDM and metrology'), 'cnc-fertigung'),
      m(T('Werkstoffkunde', 'Materials science'), T('Zug-, Druck- und Härteprüfung, Bruchanalyse, zerstörungsfreie Verfahren', 'Tensile, compression and hardness tests, fracture analysis, non-destructive methods'), 'werkstoffpruefung'),
      m(T('Wartung und Instandhaltung', 'Maintenance and repair'), T('Defekte Drehmaschine im Team untersucht und die Antriebswelle ersetzt', 'Examined a faulty lathe as a team and replaced its drive shaft')),
    ],
  },
  {
    id: 'automation',
    name: T('Automatisierung', 'Automation', 'Otomasyon'),
    image: 'amt_setup',
    modules: [
      m(T('Autonome mobile Systeme', 'Autonomous mobile systems'), T('Roboter mit Kamera, LiDAR-Karte und eigener Bahnplanung', 'Robot with camera, LiDAR map and own path planning'), 'autonome-navigation'),
      m(T('Mess-, Steuer- und Regelungstechnik', 'Measurement and control engineering'), T('Sechs Versuche bis zum PID-Regler auf dem Arduino Due', 'Six experiments up to a PID controller on the Arduino Due'), 'regelungstechnik'),
      m(T('Automatisierungstechnik', 'Automation technology'), T('SPS-Programmierung in PC WORX und Drehzahlregelung', 'PLC programming in PC WORX and speed control'), 'sps-drehzahlregelung'),
      m(T('Mechatronik', 'Mechatronics'), T('Kaskadenregelung einer Gleichstrommaschine in Simulink', 'Cascade control of a DC machine in Simulink'), 'antriebsregelung-simulink'),
      m(T('Elektrische Antriebstechnik', 'Electric drives'), T('Versuche an elektrischen Antrieben, Bericht zur 3-kW-Asynchronmaschine', 'Experiments on electric drives, report on the 3 kW induction machine')),
    ],
  },
  {
    id: 'informatik',
    name: T('Informatik und KI', 'Computing and AI', 'Bilişim ve YZ'),
    image: 'tars_c',
    modules: [
      m(T('Studienarbeit', 'Student research project'), T('Lokale KI zur Klausurkorrektur mit eigener Testarchitektur, Note 1,0', 'Local AI for exam grading with our own test architecture, grade 1.0'), 'ki-klausurkorrektur'),
      m(T('Interdisziplinäres Projekt', 'Interdisciplinary project'), T('Früherkennung von Sepsis mit maschinellem Lernen', 'Early detection of sepsis with machine learning'), 'sepsis-frueherkennung'),
      m(T('Angewandte künstliche Intelligenz', 'Applied artificial intelligence'), T('Sicherheitsstudie an einem lokalen Sprachmodell, Note 1,3', 'Safety study on a local language model, grade 1.3'), 'llm-sicherheit'),
      m(T('Maschinelles Lernen und Datenanalyse', 'Machine learning and data analysis'), T('Strompreise vorhersagen aus 35.083 Stundenwerten, Note 1,3', 'Forecasting power prices from 35,083 hourly values, grade 1.3'), 'strompreisprognose'),
      m(T('Softwareanwendung im Maschinenbau', 'Software in mechanical engineering'), T('Messsystem mit Raspberry Pi und lernender Algorithmus', 'Measurement system with Raspberry Pi and a learning algorithm'), 'raspberry-pi-q-learning'),
      m(T('Bildverarbeitung', 'Image processing'), T('Elf Python-Labore: Kantenerkennung, Fourier, CT-Rekonstruktion, Kalman-Filter', 'Eleven Python labs: edge detection, Fourier, CT reconstruction, Kalman filter')),
      m(T('Angewandte Informatik', 'Applied computer science'), T('13 MATLAB-Labore von Fourier-Reihen bis zum App Designer', '13 MATLAB labs from Fourier series to App Designer')),
    ],
  },
  {
    id: 'projekte',
    name: T('Physik und Projekte', 'Physics and projects', 'Fizik ve projeler'),
    image: 'msr_ni',
    modules: [
      m(T('Praxisprojekt', 'Practical project'), T('Schwingungsanalyse einer Waschmaschine mit Smartphone und MATLAB', 'Vibration analysis of a washing machine with smartphone and MATLAB'), 'waschmaschine-schwingungsanalyse'),
      m(T('Experimentalphysik', 'Experimental physics'), T('Zwölf Versuche von der Biegelinie bis zur Emissionsspektroskopie', 'Twelve experiments from bending lines to emission spectroscopy')),
      m(T('Bachelorprojekt', 'Bachelor project'), T('Mondmission in Kerbal Space Program: Missionsplanung, Simulation und Risiko', 'Moon mission in Kerbal Space Program: mission planning, simulation and risk')),
      m(T('Projektmanagement', 'Project management'), T('Scrum, Risikomatrix und Burndown-Chart im Team angewandt', 'Scrum, risk matrix and burndown chart applied in a team')),
    ],
  },
];
