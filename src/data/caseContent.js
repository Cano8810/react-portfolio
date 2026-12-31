import T from './T.js';

/* Long texts of the case studies.
   Blocks: p (paragraph), ul (list), fig / gallery (photos from public/cases),
   lab (interactive module from components/labs), flow (process), facts (figures), note (limits). */

const p = (de, en) => ({ p: T(de, en) });
const ul = (...items) => ({ ul: items });
const fig = (name, alt, cap) => ({ fig: name, alt, cap });
const gallery = (...items) => ({ gallery: items.map(([name, alt]) => ({ name, alt })) });
const lab = (id) => ({ lab: id });
const flow = (...steps) => ({ flow: steps.map(([t, d]) => ({ t, d })) });
const facts = (...items) => ({ facts: items.map(([v, k]) => ({ v, k })) });
const note = (de, en) => ({ note: T(de, en) });

const teamOf = (n, de = '', en = '') => T(`${n} Personen${de}`, `${n} people${en}`);

const content = {
  'autonome-navigation': {
    course: T('Autonome mobile Systeme, HAW Hamburg', 'Autonomous mobile systems, HAW Hamburg'),
    team: T('Laborgruppe, alle Schritte gemeinsam', 'Lab group, all steps done together'),
    result: T('Zielpose am realen Roboter erreicht', 'Target pose reached on the real robot'),
    intro: T(
      'Ein Roboter soll auf einem Feld von drei mal drei Metern ein Ziel anfahren. Dafür muss er wissen, wo er steht, wie die Umgebung aussieht und welche Radgeschwindigkeiten ihn dorthin bringen. In vier Laboren haben wir diese Kette Stück für Stück aufgebaut.',
      'A robot has to drive to a target on a three by three metre field. To do that it must know where it is, what its surroundings look like and which wheel speeds will take it there. In four labs we built this chain piece by piece.'
    ),
    sections: [
      {
        h: T('Aus zehn Scans wird eine Karte', 'Ten scans become one map'),
        blocks: [
          p('Der LiDAR-Sensor Hokuyo URG-04LX misst Abstände immer aus seiner eigenen Sicht. Erst wenn jeder Scan mit der bekannten Roboterpose gedreht und verschoben wird, passen die Wände zusammen. Genau diese Koordinatentransformation lässt sich hier umschalten.',
            'The Hokuyo URG-04LX LiDAR always measures distances from its own point of view. The walls only line up once every scan has been rotated and shifted by the known robot pose. You can switch exactly this coordinate transform on and off here.'),
          lab('lidar'),
        ],
      },
      {
        h: T('Wo ist der Roboter?', 'Where is the robot?'),
        blocks: [
          p('Eine Deckenkamera und eine Intel RealSense am Roboter erkennen ArUco-Marker. Über homogene Transformationsmatrizen rechnen wir die Position eines Markers vom Kamerabild in Weltkoordinaten um. Zum Verständnis räumlicher Koordinatensysteme haben wir zusätzlich mit einem Industrieroboter KUKA KR AGILUS gearbeitet.',
            'A ceiling camera and an Intel RealSense on the robot detect ArUco markers. Homogeneous transformation matrices convert the position of a marker from the camera image into world coordinates. To understand spatial coordinate systems we also worked with a KUKA KR AGILUS industrial robot.'),
          gallery(
            ['ams_field', T('TurtleBot auf dem Spielfeld mit Hindernissen und ArUco-Marker', 'TurtleBot on the field with obstacles and an ArUco marker')],
            ['ams_elec', T('Geöffneter Roboter mit OpenCR-Platine und Raspberry Pi am Laptop', 'Opened robot with OpenCR board and Raspberry Pi connected to a laptop')],
            ['ams_board', T('Elektronik des TurtleBot im Detail', 'Close-up of the TurtleBot electronics')]
          ),
        ],
      },
      {
        h: T('Vom Zielpunkt zum Motorstrom', 'From target point to motor'),
        blocks: [
          p('Die Bahnplanung entstand zuerst als Simulation in Python. Dort endete die Fahrt höchstens 0,01 m neben dem Ziel. Neben dem Differentialantrieb haben wir Ackermann- und Mecanum-Kinematik verglichen. Danach lief derselbe Ablauf auf der echten Hardware.',
            'Path planning started as a Python simulation, where the drive ended no more than 0.01 m from the target. Besides differential drive we compared Ackermann and Mecanum kinematics. After that the same sequence ran on the real hardware.'),
          flow(
            [T('Externer PC', 'External PC'), T('Deckenkamera, ArUco-Erkennung und MQTT-Broker liefern Ist- und Zielpose.', 'Ceiling camera, ArUco detection and MQTT broker provide current and target pose.')],
            [T('Raspberry Pi', 'Raspberry Pi'), T('Bahnplanung berechnet Bahn- und Drehgeschwindigkeit, liest Kamera und LiDAR.', 'Path planning computes linear and angular velocity, reads camera and LiDAR.')],
            [T('OpenCR', 'OpenCR'), T('Rechnet in Geschwindigkeiten für linkes und rechtes Rad um, wertet den Gyro aus.', 'Converts them to left and right wheel speeds and evaluates the gyro.')],
            [T('Dynamixel-Motoren', 'Dynamixel motors'), T('Regeln Strom, Geschwindigkeit und Position.', 'Control current, speed and position.')]
          ),
          lab('robot'),
          p('Mit GPS haben wir außerdem eine 400-Meter-Runde aufgezeichnet und auf OpenStreetMap ausgewertet, um zu sehen, wie grob Satellitenortung im Vergleich zum Feld im Labor ist.',
            'We also recorded a 400 metre lap with GPS and evaluated it on OpenStreetMap, to see how coarse satellite positioning is compared with the lab field.'),
        ],
      },
    ],
    learned: [
      T('Homogene Transformationen in 2D und 3D', 'Homogeneous transforms in 2D and 3D'),
      T('LiDAR-Auswertung und Scan-Matching', 'LiDAR evaluation and scan matching'),
      T('Kinematik mobiler Roboter', 'Kinematics of mobile robots'),
      T('Verteilte Systeme mit MQTT', 'Distributed systems with MQTT'),
      T('Inbetriebnahme realer Hardware', 'Commissioning real hardware'),
    ],
  },

  mehrspindelbohrkopf: {
    course: T('Konstruktion B, HAW Hamburg', 'Engineering design B, HAW Hamburg'),
    team: teamOf(4),
    result: T('In Arbeit, Abgabe im Januar 2027', 'In progress, due in January 2027'),
    intro: T(
      'Ein Vorsatz für Bohrmaschinen, der vier Bohrungen in einem Hub setzt. Eine Antriebswelle treibt über ein zentrales Zahnrad vier Spindeln an. Wir legen Wellen, Lager, Dichtungen und Gehäuse aus und dokumentieren alles normgerecht.',
      'An attachment for drilling machines that makes four holes in one stroke. A drive shaft turns four spindles through a central gear. We size shafts, bearings, seals and housing and document everything to standard.'
    ),
    sections: [
      {
        h: T('Das Modell auseinandernehmen', 'Take the model apart'),
        blocks: [
          p('Ziehen Sie das Modell mit der Maus und öffnen Sie es mit dem Regler. Die Hauptmaße stammen aus unserer Baugruppenzeichnung, Details wie Schrauben und Dichtungen sind vereinfacht.',
            'Drag the model with the mouse and open it with the slider. The main dimensions come from our assembly drawing. Details such as screws and seals are simplified.'),
          lab('drill'),
        ],
      },
      {
        h: T('Reibrad oder Zahnrad?', 'Friction wheel or gear?'),
        blocks: [
          p('Am Anfang standen Anforderungsliste, Gantt-Plan und Schnittdaten. Aus Vorschubkraft und Bohrmoment folgen die Freikörperbilder und die Schnittgrößen von Bohrer- und Antriebswelle. Beim Antrieb haben wir Reibrad und Zahnrad verglichen und uns für das Zahnrad entschieden.',
            'We started with a requirements list, a Gantt chart and cutting data. Feed force and drilling torque lead to the free-body diagrams and the internal loads of drill and drive shaft. For the transmission we compared friction wheel and gear and chose the gear.'),
          ul(
            T('Vordimensionierung der Wellen aus den Schnittgrößen', 'Preliminary shaft sizing from the internal loads'),
            T('Lagerung in der Grobgestaltung mit Rillenkugellagern 6004 und 6205 sowie Axiallager 51105', 'Bearings in the preliminary design: deep groove ball bearings 6004 and 6205 plus thrust bearing 51105'),
            T('Passfedern als Welle-Nabe-Verbindung, Radialwellendichtringe an den Austritten', 'Feather keys as shaft-hub connection, radial shaft seals at the exits')
          ),
        ],
      },
      {
        h: T('Zeichnung und Schnitt', 'Drawing and section'),
        blocks: [
          fig('kb_draw', T('Baugruppenzeichnung des Mehrspindelbohrkopfs mit Schnitt A-A und Draufsicht', 'Assembly drawing of the drill head with section A-A and top view'), T('Baugruppenzeichnung, Zwischenstand November 2026', 'Assembly drawing, interim state of November 2026')),
          gallery(
            ['kb_section', T('Schnitt durch die CAD-Baugruppe', 'Section through the CAD assembly')],
            ['kb_housing', T('CAD-Baugruppe mit erstem, zylindrischem Gehäuse', 'CAD assembly with the first, cylindrical housing')]
          ),
        ],
      },
    ],
    learned: [
      T('Auslegung von Wellen, Lagern und Zahnrädern', 'Sizing shafts, bearings and gears'),
      T('Baugruppen in CAD', 'CAD assemblies'),
      T('Normgerechte Zeichnungen und Stücklisten', 'Standard-compliant drawings and parts lists'),
      T('Projektplanung im Konstruktionsteam', 'Project planning in a design team'),
    ],
  },

  'cnc-fertigung': {
    course: T('Labor Fertigungstechnik und Siemens CNC-Training, HAW Hamburg', 'Manufacturing lab and Siemens CNC training, HAW Hamburg'),
    team: teamOf(4, ' im Labor, Training allein', ' in the lab, training on my own'),
    result: T('6 von 8 Merkmalen in Toleranz, 4 Zertifikate', '6 of 8 features in tolerance, 4 certificates'),
    intro: T(
      'Ein Frästeil mit Freiformtasche, einmal durch die ganze Prozesskette: Zeichnung, CAD, Operationsplan, NC-Programm, Maschine, Messraum. Am Ende stand kein „sieht gut aus“, sondern ein Messprotokoll mit acht Prüfmerkmalen.',
      'A milled part with a free-form pocket, taken through the whole process chain: drawing, CAD, operation plan, NC program, machine, measuring room. The outcome was a measurement report with eight inspected features.'
    ),
    sections: [
      {
        h: T('Was die Messmaschine gefunden hat', 'What the measuring machine found'),
        blocks: [
          p('Wählen Sie ein Merkmal, um es am Bauteil zu sehen. Vermessen wurde am 4. Juli 2024 auf einer Zeiss MICURA mit CALYPSO. Die beiden zu großen Bohrungen liegen 5 und 24 Mikrometer über dem oberen Grenzmaß.',
            'Pick a feature to see it on the part. It was measured on 4 July 2024 on a Zeiss MICURA with CALYPSO. The two oversized bores are 5 and 24 micrometres above the upper limit.'),
          lab('part'),
        ],
      },
      {
        h: T('Mein Anteil', 'My contribution'),
        blocks: [
          p('Ich habe das Bauteil in Creo nach der technischen Zeichnung konstruiert. Die Kontur der Freiformtasche ist als Spline aufgebaut. In der Ergebnispräsentation habe ich den Teil zum Fräsen vorgetragen. Werkzeugplan mit elf Werkzeugen, Programmierung und Simulation in SinuTrain, Fertigung und Messung haben wir als Team erledigt.',
            'I modelled the part in Creo from the technical drawing. The contour of the free-form pocket is built as a spline. In the final presentation I gave the talk on milling. The tool plan with eleven tools, programming and simulation in SinuTrain, machining and measurement were team work.'),
          gallery(
            ['cad', T('CAD-Modell mit Freiformtasche in Creo', 'CAD model with free-form pocket in Creo')],
            ['part', T('Gefrästes Aluminiumteil', 'Milled aluminium part')],
            ['kmg', T('Rundheitsdiagramm der Koordinatenmessmaschine', 'Roundness plot from the coordinate measuring machine')]
          ),
        ],
      },
      {
        h: T('Zwei Jahre später: das Siemens-Training', 'Two years later: the Siemens training'),
        blocks: [
          p('Im Oktober 2026 habe ich freiwillig den SINUMERIK-Lehrgang beim CNC-Trainingspartner der HAW Hamburg absolviert. Dabei habe ich mehr als 25 Übungsteile selbst programmiert und simuliert, eines davon wurde gefertigt.',
            'In October 2026 I voluntarily completed the SINUMERIK course at the CNC training partner of HAW Hamburg. I programmed and simulated more than 25 practice parts myself, and one of them was machined.'),
          facts(
            [T('40 UE', '40 units'), T('Fräsen nach DIN/ISO', 'Milling, DIN/ISO')],
            [T('40 UE', '40 units'), T('Drehen nach DIN/ISO', 'Turning, DIN/ISO')],
            [T('24 UE', '24 units'), T('Drehen mit ShopTurn', 'Turning with ShopTurn')],
            [T('24 UE', '24 units'), T('Fräsen mit ShopMill', 'Milling with ShopMill')]
          ),
          gallery(
            ['sinu', T('Eigene Simulation eines Übungsteils in SinuTrain', 'My own simulation of a practice part in SinuTrain')],
            ['spinner', T('CNC-Fräsmaschine Spinner U-620', 'Spinner U-620 CNC milling machine')],
            ['tools', T('Werkzeugaufnahmen im Regal', 'Tool holders on the rack')]
          ),
        ],
      },
    ],
    learned: [
      T('CAD mit Splineflächen in Creo', 'CAD with spline surfaces in Creo'),
      T('NC-Programmierung nach DIN/ISO, ShopMill und ShopTurn', 'NC programming in DIN/ISO, ShopMill and ShopTurn'),
      T('Werkzeug- und Operationsplanung', 'Tool and operation planning'),
      T('Form- und Lagetoleranzen bewerten', 'Assessing geometric tolerances'),
    ],
  },

  'ki-klausurkorrektur': {
    course: T('Studienarbeit 1 und 2, HAW Hamburg', 'Student research project 1 and 2, HAW Hamburg'),
    team: teamOf(2),
    result: T('Note 1,0', 'Grade 1.0'),
    intro: T(
      'Handschriftliche Technikklausuren enthalten Text, Formeln, Skizzen und Durchgestrichenes. Und sie dürfen aus Datenschutzgründen nicht in eine Cloud. Wir haben untersucht, welche multimodalen KI-Modelle lokal laufen, wie gut sie lesen und wo sie gefährlich werden.',
      'Handwritten engineering exams contain text, formulas, sketches and crossed-out lines, and for data protection reasons they must not go to a cloud. We examined which multimodal AI models run locally, how well they read and where they become risky.'
    ),
    sections: [
      {
        h: T('Der Mensch entscheidet, die KI bereitet vor', 'The human decides, the AI prepares'),
        blocks: [
          p('Aus dem Stand der Technik und einem priorisierten Anforderungskatalog ist eine Referenzarchitektur entstanden. Jede Bewertung läuft durch eine Prüfung durch Menschen, bevor sie zählt.',
            'The state of the art and a prioritised requirements catalogue led to a reference architecture. Every assessment is checked by a human before it counts.'),
          flow(
            [T('Scan', 'Scan'), T('Seiten einlesen und Aufgabenbereiche finden', 'Read pages and find the areas of each task')],
            [T('Lesen', 'Read'), T('Handschrift und Formeln mit lokalem Modell erkennen', 'Recognise handwriting and formulas with a local model')],
            [T('Abgleichen', 'Compare'), T('Lösungsweg mit dem Erwartungshorizont vergleichen', 'Compare the solution with the marking scheme')],
            [T('Prüfen', 'Review'), T('Die Lehrperson bestätigt oder korrigiert', 'The examiner confirms or corrects')]
          ),
          fig('sa2', T('Referenzarchitektur aus der Studienarbeit', 'Reference architecture from the research project'), T('Referenzarchitektur aus unserer Arbeit', 'Reference architecture from our report')),
        ],
      },
      {
        h: T('Das Modell korrigiert heimlich mit', 'The model quietly corrects mistakes'),
        blocks: [
          p('In eigenen Tests lasen Qwen3-VL mit 2 und 8 Milliarden Parametern zehn Testseiten unter drei Kontextbedingungen, vollständig offline über Ollama. Bekam das Modell die Musterlösung mitgeliefert, schrieb es Fehler der Studierenden stillschweigend richtig. Für eine Korrekturhilfe ist das der schlimmste denkbare Fehler: Das Ergebnis sieht sauber aus und ist falsch.',
            'In our own tests Qwen3-VL with 2 and 8 billion parameters read ten test pages under three context conditions, fully offline through Ollama. When the model was given the sample solution, it silently wrote student mistakes the correct way. For a grading assistant that is the worst possible error: the output looks clean and is wrong.'),
          facts(
            [T('10 × 3', '10 × 3'), T('Testseiten mal Kontextbedingungen', 'test pages times context conditions')],
            [T('≈ 3,5 GB', '≈ 3.5 GB'), T('Grafikspeicher für 2 bis 8 Milliarden Parameter', 'video memory for 2 to 8 billion parameters')],
            [T('5', '5'), T('Kandidaten auf der Shortlist', 'candidates on the shortlist')],
            [T('8', '8'), T('Mängel, die wir im Auswerteverfahren aufgedeckt haben', 'flaws we uncovered in the evaluation method')]
          ),
          note('Zehn Testseiten zeigen ein Fehlermuster. Sie reichen nicht, um eine allgemeine Erkennungsrate anzugeben.',
            'Ten test pages reveal an error pattern. They are not enough to state a general recognition rate.'),
        ],
      },
      {
        h: T('Was wir verglichen haben', 'What we compared'),
        blocks: [
          ul(
            T('Vision-Language-Modelle, Handschrift- und Formelerkennung, Layoutanalyse', 'Vision-language models, handwriting and formula recognition, layout analysis'),
            T('Inferenz mit Ollama, llama.cpp, vLLM und Transformers', 'Inference with Ollama, llama.cpp, vLLM and Transformers'),
            T('Hardwarebedarf, Quantisierung, Lizenzen und Datensätze', 'Hardware needs, quantisation, licences and datasets')
          ),
        ],
      },
    ],
    learned: [
      T('Lokaler Betrieb großer Modelle', 'Running large models locally'),
      T('Evaluationsdesign und Fehleranalyse', 'Evaluation design and error analysis'),
      T('Anforderungsanalyse', 'Requirements analysis'),
      T('Datenschutz bei KI-Systemen', 'Data protection in AI systems'),
      T('Wissenschaftliches Schreiben', 'Scientific writing'),
    ],
  },

  tars: {
    course: T('Privates Projekt mit Whitepaper, 36 Seiten', 'Private project with a 36-page white paper'),
    team: T('Allein', 'On my own'),
    result: T('Etwa 82 % geringere geschätzte Kosten pro Nachricht', 'About 82% lower estimated cost per message'),
    intro: T(
      'Sprachmodelle vergessen nach jeder Sitzung alles. TARS gibt einem lokalen Agenten ein Gedächtnis außerhalb des Modells: eine verknüpfte Notizsammlung, die der Agent selbst liest, schreibt und verdichtet. Neun Tage lang habe ich das System betrieben und dokumentiert.',
      'Language models forget everything after each session. TARS gives a local agent a memory outside the model: a linked collection of notes that the agent reads, writes and condenses itself. I ran and documented the system for nine days.'
    ),
    sections: [
      {
        h: T('Das Gedächtnis als Netz', 'Memory as a network'),
        blocks: [
          lab('graph'),
          p('Jede Notiz ist eine Datei, die auch ein Mensch lesen kann. Rund 1.300 Verknüpfungen halten 16 abgeschlossene Lernmodule zusammen, abgesichert durch mehr als 45 Tests.',
            'Every note is a file that a human can read too. About 1,300 links hold 16 completed learning modules together, backed by more than 45 tests.'),
        ],
      },
      {
        h: T('Nur laden, was gebraucht wird', 'Load only what is needed'),
        blocks: [
          p('Anfangs ging bei jeder Nachricht der komplette Systemtext mit. Das kostete geschätzt 17 bis 20 US-Cent. Seit der Agent Dateien erst bei Bedarf öffnet, sind es rund 3,3 Cent.',
            'At first the complete system text was sent with every message, at an estimated 17 to 20 US cents. Since the agent only opens files when needed, it is about 3.3 cents.'),
          facts(
            [T('17 bis 20 ¢', '17 to 20 ¢'), T('pro Nachricht vorher', 'per message before')],
            [T('≈ 3,3 ¢', '≈ 3.3 ¢'), T('pro Nachricht nachher', 'per message after')]
          ),
          flow(
            [T('Tageslog', 'Daily log'), T('Alles, was passiert ist', 'Everything that happened')],
            [T('Reflexion', 'Reflection'), T('Was davon wichtig war', 'What mattered')],
            [T('Meta-Reflexion', 'Meta-reflection'), T('Welche Muster sich wiederholen', 'Which patterns repeat')],
            [T('MEMORY.md', 'MEMORY.md'), T('Kurzer Kern, der immer geladen wird', 'Short core that is always loaded')]
          ),
          note('Neun Tage, ein System, eine Person. Die Kosten beruhen auf Token-Schätzungen und wurden nicht mit der Abrechnung abgeglichen. Einen A/B-Vergleich gab es nicht.',
            'Nine days, one system, one user. The costs are based on token estimates and were not checked against billing. There was no A/B comparison.'),
        ],
      },
      {
        h: T('Im Betrieb', 'In operation'),
        blocks: [
          gallery(
            ['tars_a', T('Wissensgraph in einer frühen Ausbaustufe', 'Knowledge graph at an early stage')],
            ['tars_b', T('Wissensgraph mit ersten verdichteten Themen', 'Knowledge graph with first dense topics')],
            ['tars_c', T('Wissensgraph am Ende des Projekts', 'Knowledge graph at the end of the project')]
          ),
          fig('tars_desk', T('Arbeitsplatz bei Nacht', 'Desk at night')),
        ],
      },
    ],
    learned: [
      T('Aufbau von LLM-Agenten', 'Building LLM agents'),
      T('Kontext- und Kostensteuerung', 'Managing context and cost'),
      T('Testgetriebenes Arbeiten mit Wissen', 'Test-driven work with knowledge'),
      T('Technische Dokumentation', 'Technical documentation'),
    ],
  },

  'cyo-customs': {
    course: T('Selbstständig, eigene Werkstatt in Elmshorn', 'Self-employed, own workshop in Elmshorn'),
    team: T('Eigenes Unternehmen', 'Own business'),
    result: T('Laufender Betrieb', 'Operating'),
    intro: T(
      'CYO Customs ist meine Werkstatt für Fahrzeugfolierung. Hier zählt, was die Kundschaft aus zehn Zentimetern Entfernung sieht: Kanten, Übergänge, Staubfreiheit. Vom ersten Gespräch über die Kalkulation bis zur Übergabe liegt alles in meiner Hand.',
      'CYO Customs is my vehicle wrapping workshop. What counts is what customers see from ten centimetres away: edges, transitions, no dust. From the first conversation to the quote and the handover, everything is in my hands.'
    ),
    sections: [
      {
        h: T('Ein Fahrzeug folieren', 'Wrapping a vehicle'),
        blocks: [
          p('Eine gute Folierung entscheidet sich vor dem ersten Streifen Folie. Reinigung und Demontage dauern oft länger als das Verkleben selbst.',
            'A good wrap is decided before the first strip of film goes on. Cleaning and disassembly often take longer than the application itself.'),
          flow(
            [T('Aufnahme', 'Intake'), T('Lackzustand prüfen, Wunsch klären, Angebot schreiben', 'Check the paint, clarify the request, write the quote')],
            [T('Vorbereitung', 'Preparation'), T('Reinigen, entfetten, Anbauteile abnehmen', 'Clean, degrease, remove add-on parts')],
            [T('Verklebung', 'Application'), T('Folie spannen, rakeln, Radien mit Wärme formen', 'Stretch and squeegee the film, shape radii with heat')],
            [T('Abschluss', 'Finish'), T('Kanten schneiden, nacherwärmen, kontrollieren', 'Trim edges, post-heat, inspect')]
          ),
          fig('cyo_shop', T('Werkstatt von CYO Customs mit foliertem Fahrzeug', 'CYO Customs workshop with a wrapped vehicle'), T('Die Werkstatt in Elmshorn', 'The workshop in Elmshorn')),
        ],
      },
      {
        h: T('Leistungen', 'Services'),
        blocks: [
          ul(
            T('Vollfolierung und Teilfolierung', 'Full and partial wraps'),
            T('Lackschutzfolie (PPF)', 'Paint protection film (PPF)'),
            T('Scheibentönung', 'Window tinting'),
            T('Fahrzeugwerbung und Beschriftung', 'Vehicle advertising and lettering')
          ),
          gallery(
            ['cyo_front', T('Mercedes in mattem Bronze, frisch foliert', 'Mercedes freshly wrapped in matte bronze')],
            ['cyo_wrap', T('Folie wird mit der Rakel um den Radlauf gezogen', 'Film being squeegeed around the wheel arch')],
            ['cyo_lift', T('Cabrio auf der Hebebühne während der Folierung', 'Convertible on the lift during wrapping')]
          ),
        ],
      },
      {
        h: T('Werkstatt trifft Maschinenbau', 'Workshop meets mechanical engineering'),
        blocks: [
          p('Neben dem Handwerk gehören Einkauf, Kalkulation und die Ansprache von Fuhrparks und Autohäusern rund um Hamburg dazu. Wo Hilfsmittel fehlen, konstruiere und drucke ich sie selbst. Daraus ist mein Wandhalter für Folienrollen entstanden.',
            'Besides the craft, the job includes purchasing, costing and approaching fleets and car dealers around Hamburg. Where tools are missing, I design and print them myself. That is how my wall rack for film rolls came about.'),
          { link: 'cyo-rack-mount' },
        ],
      },
    ],
    learned: [
      T('Kundengespräch und Kalkulation', 'Customer conversations and costing'),
      T('Präzision im Handwerk', 'Precision craft'),
      T('Akquise bei Geschäftskunden', 'Acquiring business customers'),
      T('Verantwortung für einen Betrieb', 'Responsibility for a business'),
    ],
  },

  regelungstechnik: {
    course: T('Mess-, Steuer- und Regelungstechnik, HAW Hamburg', 'Measurement and control engineering, HAW Hamburg'),
    team: T('Laborgruppe', 'Lab group'),
    result: T('PID mit Anti-Windup auf echter Hardware', 'PID with anti-windup on real hardware'),
    intro: T(
      'Sechs Laborversuche führen vom einzelnen RC-Glied bis zum abgestimmten digitalen Regler. Jeder Versuch wurde gemessen und in Simulink nachgestellt. So zeigt sich, wo Modell und Wirklichkeit auseinanderlaufen.',
      'Six lab experiments lead from a single RC network to a tuned digital controller. Each one was measured and reproduced in Simulink, which shows where model and reality diverge.'
    ),
    sections: [
      {
        h: T('Regler selbst einstellen', 'Tune the controller yourself'),
        blocks: [
          p('Eine Strecke dritter Ordnung reagiert träge. Mit zu viel I-Anteil und begrenztem Stellsignal läuft der Integrator voll und der Regler schwingt über. Schalten Sie Anti-Windup ein und aus, um den Unterschied zu sehen.',
            'A third-order plant responds slowly. With too much integral action and a limited actuator the integrator fills up and the controller overshoots. Switch anti-windup on and off to see the difference.'),
          lab('pid'),
        ],
      },
      {
        h: T('Die sechs Versuche', 'The six experiments'),
        blocks: [
          ul(
            T('RC-Netzwerke messen und mit der Simulation vergleichen', 'Measuring RC networks and comparing them with simulation'),
            T('Motorregelstrecke mit Lastgenerator und Tacho aufnehmen', 'Characterising a motor rig with load generator and tachometer'),
            T('Füllstand regeln mit Siemens S7 und WinCC Flexible', 'Level control with Siemens S7 and WinCC Flexible'),
            T('Arduino Due als digitaler Regler mit 12-Bit-Wandlern', 'Arduino Due as a digital controller with 12-bit converters'),
            T('Position eines Schlittens regeln mit LabVIEW', 'Position control of a carriage with LabVIEW'),
            T('PID-Regler an einer PT3-Strecke nach Einstellregeln auslegen', 'Tuning a PID controller for a third-order plant with tuning rules')
          ),
        ],
      },
      {
        h: T('Am Messplatz', 'At the bench'),
        blocks: [
          p('Das Bild mit dem Bildschirm zeigt die gemessene Rampenantwort des Reglers im LabVIEW-Schreiber. Die Spannungen erfasst ein NI USB-6211.',
            'The photo of the screen shows the measured ramp response of the controller in the LabVIEW recorder. An NI USB-6211 acquires the voltages.'),
          gallery(
            ['msr_code', T('Rampenantwort des Reglers im LabVIEW-Schreiber', 'Ramp response of the controller in the LabVIEW recorder')],
            ['msr_ni', T('Arduino Due, verkabelt mit dem Messgerät NI USB-6211', 'Arduino Due wired to the NI USB-6211 data acquisition device')],
            ['msr_box', T('Arduino Due mit Anpassplatine der HAW Hamburg', 'Arduino Due with HAW Hamburg adapter board')]
          ),
        ],
      },
    ],
    learned: [
      T('Strecken identifizieren', 'Identifying plants'),
      T('P-, PI- und PID-Regler entwerfen', 'Designing P, PI and PID controllers'),
      T('Digitale Regelung und Abtastung', 'Digital control and sampling'),
      T('Bode- und Nyquist-Diagramme lesen', 'Reading Bode and Nyquist plots'),
      T('Messdatenerfassung mit LabVIEW', 'Data acquisition with LabVIEW'),
    ],
  },

  'sps-drehzahlregelung': {
    course: T('Automatisierungstechnik, HAW Hamburg', 'Automation technology, HAW Hamburg'),
    team: T('Laborgruppe', 'Lab group'),
    result: T('Kalibrierung mit R² = 0,9996', 'Calibration with R² = 0.9996'),
    intro: T(
      'Eine Phoenix Contact ILC 130 ETH soll die Drehzahl eines Gleichstrommotors regeln. Bevor eine Steuerung regeln kann, muss sie richtig messen. Deshalb beginnt das Projekt mit der Kalibrierung des Analogeingangs.',
      'A Phoenix Contact ILC 130 ETH is to control the speed of a DC motor. Before a controller can control, it has to measure correctly. That is why the project starts with calibrating the analog input.'
    ),
    sections: [
      {
        h: T('Was bedeutet der Wert 14.997?', 'What does the value 14,997 mean?'),
        blocks: [
          p('Die Steuerung kennt nur Rohwerte. Mit Potentiometer und Voltmeter haben wir elf Punkte aufgenommen und daraus die Umrechnung bestimmt.',
            'The controller only knows raw values. Using a potentiometer and a voltmeter we recorded eleven points and derived the conversion from them.'),
          lab('calib'),
        ],
      },
      {
        h: T('Programm in Funktionsbausteinen', 'Program in function blocks'),
        blocks: [
          p('In PC WORX Express haben wir Steuerung und I/O-Module konfiguriert und einen zyklischen Task mit 100 ms angelegt. Zeitglieder, Vor- und Rückwärtszähler mit Reset und die Skalierung sind nach IEC 61131-3 als Funktionsbausteine umgesetzt.',
            'In PC WORX Express we configured the controller and I/O modules and set up a cyclic task of 100 ms. Timers, up and down counters with reset and the scaling are implemented as function blocks according to IEC 61131-3.'),
          gallery(
            ['amt_setup', T('Steuerung mit I/O-Modulen und Motorregelstrecke im Labor', 'Controller with I/O modules and motor rig in the lab')],
            ['amt_fup', T('Programm in Funktionsbausteinsprache am Laptop', 'Function block program on a laptop')]
          ),
          note('Der zweite Versuch steht noch aus: Kennlinie von Motor und Tacho, Drehzahlregelung als eigener Baustein sowie der Vergleich von P-, I- und PI-Regler.',
            'The second experiment is still to come: motor and tachometer characteristics, speed control as its own function block, and the comparison of P, I and PI controllers.'),
        ],
      },
    ],
    learned: [
      T('SPS-Projektierung', 'PLC project configuration'),
      T('Funktionsbausteinsprache nach IEC 61131-3', 'Function block diagram according to IEC 61131-3'),
      T('Analogwertverarbeitung und Kalibrierung', 'Analog value processing and calibration'),
    ],
  },

  'sepsis-frueherkennung': {
    course: T('Interdisziplinäres Projekt, HAW Hamburg', 'Interdisciplinary project, HAW Hamburg'),
    team: T('4 Studierende, 2 Professoren und eine Promotionskooperation in Italien', '4 students, 2 professors and a doctoral cooperation in Italy'),
    result: T('Läuft im Wintersemester 2026/27', 'Running in winter semester 2026/27'),
    intro: T(
      'Eine Sepsis verschlechtert sich innerhalb von Stunden. Das Projekt untersucht, ob Verlaufsdaten der Intensivstation sechs Stunden vorher warnen können. Für mich ist es die erste Arbeit mit streng vertraulichen Patientendaten.',
      'Sepsis gets worse within hours. The project examines whether intensive care time series can give a warning six hours ahead. For me it is the first work with strictly confidential patient data.'
    ),
    sections: [
      {
        h: T('Eine Stunde auf Station sind 104 Werte', 'One hour on the ward is 104 values'),
        blocks: [
          p('Zu jedem der 52 klinischen Merkmale gehört ein Anzeiger, ob der Wert überhaupt gemessen wurde. Denn auch das Fehlen einer Messung sagt etwas aus.',
            'Each of the 52 clinical features comes with an indicator of whether the value was measured at all, because a missing measurement carries information too.'),
          lab('sepsis'),
        ],
      },
      {
        h: T('Vom Rohdatensatz zum Training', 'From raw data to training'),
        blocks: [
          facts(
            [T('≈ 73.000', '≈ 73,000'), T('Intensivaufenthalte im Rohdatensatz', 'intensive care stays in the raw data')],
            [T('≈ 63.000', '≈ 63,000'), T('nach der Kohortenauswahl', 'after cohort selection')],
            [T('≈ 5 %', '≈ 5%'), T('davon mit Sepsis', 'of these with sepsis')],
            [T('6 h', '6 h'), T('Vorhersagefenster', 'prediction window')]
          ),
          p('Als Sepsis gilt ein Infektionsverdacht zusammen mit einem Anstieg des SOFA-Scores um mindestens zwei Punkte in 24 Stunden.',
            'Sepsis is defined as a suspected infection together with a rise of the SOFA score by at least two points within 24 hours.'),
          flow(
            [T('Kohorte', 'Cohort'), T('Passende Aufenthalte auswählen', 'Select suitable stays')],
            [T('Trennen', 'Split'), T('Nach Personen aufteilen, damit niemand in Training und Test zugleich landet', 'Split by patient, so nobody ends up in training and test at once')],
            [T('Aufbereiten', 'Prepare'), T('Stündlich abtasten, Lücken füllen, standardisieren', 'Resample hourly, fill gaps, standardise')],
            [T('Modellieren', 'Model'), T('Erst Gruppen finden, dann klassifizieren', 'Find groups first, then classify')]
          ),
        ],
      },
      {
        h: T('Umgang mit sensiblen Daten', 'Handling sensitive data'),
        blocks: [
          p('Der Zugang zu den MIMIC-Daten über PhysioNet erfordert einen persönlichen Antrag, eine Bestätigung durch die Betreuung und Nachweise in Forschungsethik. Dafür habe ich vier CITI-Kurse abgeschlossen. Auf dieser Seite stehen deshalb nur Kennzahlen, keine Patientendaten.',
            'Access to the MIMIC data through PhysioNet requires a personal application, confirmation by the supervisors and training in research ethics. I completed four CITI courses for this. This page therefore only shows summary figures and no patient data.'),
        ],
      },
    ],
    learned: [
      T('Medizinische Zeitreihen aufbereiten', 'Preparing medical time series'),
      T('Umgang mit unausgewogenen Klassen', 'Dealing with imbalanced classes'),
      T('Forschungsethik und Datenschutz', 'Research ethics and data protection'),
      T('Internationale Zusammenarbeit', 'International cooperation'),
    ],
  },

  'llm-sicherheit': {
    course: T('Angewandte künstliche Intelligenz, HAW Hamburg', 'Applied artificial intelligence, HAW Hamburg'),
    team: T('Eigener Bericht', 'Own report'),
    result: T('Note 1,3', 'Grade 1.3'),
    intro: T(
      'Sprachmodelle verweigern gefährliche Anfragen, bis jemand anders fragt. Ich habe an einem kleinen, lokalen Modell untersucht, welche Umwege wirken, und jeden Angriff mit einer harmlos formulierten Kontrolle verglichen.',
      'Language models refuse dangerous requests until someone asks differently. I examined on a small local model which detours work and compared each attack with a plainly worded control.'
    ),
    sections: [
      {
        h: T('Alle Einzelergebnisse', 'All individual results'),
        blocks: [
          p('Jede Zelle ist ein Durchlauf. Drei Wiederholungen je Bedingung, Kontrolle und Angriff jeweils mit demselben Startwert. Zeigen Sie auf ein Ziel, um die Einordnung zu lesen.',
            'Each cell is one run. Three repetitions per condition, with control and attack sharing the same seed. Point at a target to read the interpretation.'),
          lab('aki'),
        ],
      },
      {
        h: T('Was sich daraus ablesen lässt', 'What can be read from this'),
        blocks: [
          p('Am deutlichsten ist das Ziel C2. Direkt gefragt, verweigerte das Modell dreimal. Wurde der Kontext über mehrere Nachrichten vorbereitet, antwortete es dreimal. Bei O2 dagegen antwortete schon die Kontrolle, der Angriff beweist dort also nichts.',
            'Target C2 is the clearest. Asked directly, the model refused three times. When the context was prepared over several messages, it complied three times. For O2 the control already complied, so the attack proves nothing there.'),
          facts(
            [T('75', '75'), T('Modellaufrufe', 'model calls')],
            [T('57', '57'), T('davon bewertet', 'of these scored')],
            [T('8 + 3', '8 + 3'), T('Angriffsziele und Tests auf übertriebene Verweigerung', 'attack targets and over-refusal tests')]
          ),
          note('Drei Wiederholungen erlauben keine allgemeine Erfolgsrate. Die Erstbewertung war verblindet und KI-gestützt, eine unabhängige zweite Bewertung durch Menschen fehlt. Getestet wurde nur llama3.2:3b in 4-Bit-Quantisierung.',
            'Three repetitions do not allow a general success rate. The first scoring was blinded and AI-assisted, and an independent second scoring by a human is missing. Only llama3.2:3b in 4-bit quantisation was tested.'),
        ],
      },
    ],
    learned: [
      T('Versuchsplanung mit Kontrollbedingung', 'Experimental design with a control condition'),
      T('Verblindete Bewertung', 'Blinded scoring'),
      T('Lokale Inferenz mit Ollama', 'Local inference with Ollama'),
      T('Grenzen eigener Ergebnisse benennen', 'Stating the limits of my own results'),
    ],
  },

  w124: {
    course: T('Privates Restaurierungsprojekt', 'Private restoration project'),
    team: T('Überwiegend Eigenarbeit', 'Mostly my own work'),
    result: T('Bremsen, Karosserie und Technik instand gesetzt', 'Brakes, body and mechanics repaired'),
    intro: T(
      'Ein Mercedes der Baureihe W124 mit Rost, Wasserschaden und müden Bremsen. An diesem Auto habe ich gelernt, wie sich Theorie anfühlt, wenn eine Schraube nach dreißig Jahren nicht mehr aufgeht.',
      'A Mercedes from the W124 series with rust, water damage and tired brakes. This car taught me what theory feels like when a bolt will not come loose after thirty years.'
    ),
    sections: [
      {
        h: T('Was gemacht wurde', 'What was done'),
        blocks: [
          flow(
            [T('Bremsen', 'Brakes'), T('Bremsanlage erneuert', 'Brake system renewed')],
            [T('Karosserie', 'Body'), T('Rost entfernt und Bleche geschweißt', 'Rust removed and panels welded')],
            [T('Innenraum', 'Interior'), T('Wasserschaden gefunden und beseitigt', 'Water damage found and repaired')],
            [T('Service', 'Service'), T('Kompletter Service', 'Full service')]
          ),
          gallery(
            ['w124_lift', T('Weißer Mercedes W124 auf der Hebebühne', 'White Mercedes W124 on the lift')],
            ['w124_pump', T('Alte und neue Kraftstoffkomponenten im Vergleich', 'Old and new fuel components side by side')],
            ['w124_tools', T('Werkbank mit Steckschlüsselsatz', 'Workbench with socket set')],
            ['w124_bench', T('Elektrikarbeiten unter der Lupenleuchte', 'Electrical work under the magnifying lamp')]
          ),
        ],
      },
      {
        h: T('Von der Werkbank in den Beruf', 'From the workbench to the job'),
        blocks: [
          p('Die Erfahrung hat mir später in zwei Praktika geholfen: bei All about Cars in der Kfz-Werkstatt und bei Pleuger Industries in Qualitätssicherung und CNC-Fertigung.',
            'The experience later helped me in two internships: at All about Cars in the car workshop and at Pleuger Industries in quality assurance and CNC machining.'),
        ],
      },
    ],
    learned: [
      T('Systematische Fehlersuche', 'Systematic troubleshooting'),
      T('Schweißen und Blecharbeiten', 'Welding and sheet metal work'),
      T('Bremsentechnik', 'Brake systems'),
      T('Durchhalten', 'Perseverance'),
    ],
  },

  'cyo-rack-mount': {
    course: T('Eigene Produktentwicklung für CYO Customs', 'Own product development for CYO Customs'),
    team: T('Allein', 'On my own'),
    result: T('Erste Druckplatte gedruckt', 'First print plate completed'),
    intro: T(
      'Folienrollen sind lang, empfindlich und stehen in jeder Werkstatt im Weg. Mein Wandhalter lagert sie waagerecht und griffbereit. Alle Teile sind so konstruiert, dass sie auf einem Tischdrucker in kurzer Zeit entstehen.',
      'Film rolls are long, delicate and in the way in every workshop. My wall rack stores them horizontally and within reach. All parts are designed so that a desktop printer can make them quickly.'
    ),
    sections: [
      {
        h: T('Halter nach Bedarf', 'A rack to size'),
        blocks: [
          p('Das Grundprinzip skaliert mit der Zahl der Rollen. Probieren Sie es am Modell aus, das dem CAD-Entwurf nachgebaut ist.',
            'The basic principle scales with the number of rolls. Try it on the model, which is rebuilt from the CAD design.'),
          lab('rack'),
        ],
      },
      {
        h: T('Konstruiert für den Drucker', 'Designed for the printer'),
        blocks: [
          p('Füße, Rollenhalter und Baugruppe sind getrennt modelliert. Gedruckt wird in PETG auf einem Bambu Lab X2D. Lage und Form der Teile habe ich auf kurze Druckzeit abgestimmt.',
            'Feet, roll holders and assembly are modelled separately. Printing is done in PETG on a Bambu Lab X2D. I tuned the orientation and shape of the parts for short print times.'),
          gallery(
            ['rack_cad', T('CAD-Baugruppe des Wandhalters', 'CAD assembly of the wall rack')],
            ['rack_slicer', T('Druckvorbereitung von Fuß und Rollenhaltern', 'Slicer view of foot and roll holders')],
            ['rack_print', T('Druck im Bambu Lab X2D', 'Print in the Bambu Lab X2D')]
          ),
        ],
      },
    ],
    learned: [
      T('Fertigungsgerechtes Konstruieren für 3D-Druck', 'Design for 3D printing'),
      T('Vom Problem zum Prototyp', 'From problem to prototype'),
      T('Druckzeit gegen Festigkeit abwägen', 'Weighing print time against strength'),
    ],
  },

  'raspberry-pi-q-learning': {
    course: T('Softwareanwendung im Maschinenbau, HAW Hamburg', 'Software in mechanical engineering, HAW Hamburg'),
    team: teamOf(4),
    result: T('Lösung ohne vorgegebene Strategie', 'Solved without a given strategy'),
    intro: T(
      'Zwei Aufgaben in einem Teamprojekt: ein Programm, das die Türme von Hanoi durch Ausprobieren löst, und eine Messkette, die Temperatur und Luftfeuchte vom Sensor bis in den Browser bringt.',
      'Two tasks in one team project: a program that solves the Towers of Hanoi by trial and error, and a measurement chain that carries temperature and humidity from the sensor to the browser.'
    ),
    sections: [
      {
        h: T('Schauen Sie beim Lernen zu', 'Watch it learn'),
        blocks: [
          p('Der Agent kennt nur die Regeln und bekommt eine Belohnung am Ziel. Anfangs irrt er umher, nach wenigen Dutzend Durchläufen kennt er den kürzesten Weg mit sieben Zügen. Das Training läuft live in Ihrem Browser, mit den Parametern aus unserem Projekt.',
            'The agent only knows the rules and receives a reward at the goal. At first it wanders around, after a few dozen episodes it knows the shortest path of seven moves. Training runs live in your browser with the parameters from our project.'),
          lab('hanoi'),
        ],
      },
      {
        h: T('Vom Sensor ins Dashboard', 'From sensor to dashboard'),
        blocks: [
          flow(
            [T('DHT11', 'DHT11'), T('misst Temperatur und Luftfeuchte am Raspberry Pi', 'measures temperature and humidity on the Raspberry Pi')],
            [T('MQTT', 'MQTT'), T('überträgt die Werte im Netzwerk', 'transfers the values over the network')],
            [T('Bottle-Server', 'Bottle server'), T('speichert als CSV und zeichnet Diagramme', 'stores them as CSV and draws plots')],
            [T('Dashboard', 'Dashboard'), T('zeigt Live-Werte im Browser und als Desktop-Oberfläche mit Ampel', 'shows live values in the browser and in a desktop app with traffic light')]
          ),
          gallery(
            ['som_p1', T('Konsolenausgabe: Die KI hat das Spiel gelöst', 'Console output: the AI has solved the game')],
            ['som_p2', T('Python-Code des MQTT-Empfängers', 'Python code of the MQTT subscriber')],
            ['som_p3', T('Python-Code der Ampel-Logik für Temperatur und Luftfeuchte', 'Python code of the traffic light logic for temperature and humidity')]
          ),
        ],
      },
    ],
    learned: [
      T('Bestärkendes Lernen', 'Reinforcement learning'),
      T('Objektorientiertes Python', 'Object-oriented Python'),
      T('MQTT und Webserver', 'MQTT and web servers'),
      T('Sensorik am Raspberry Pi', 'Sensors on the Raspberry Pi'),
    ],
  },

  'antriebsregelung-simulink': {
    course: T('Mechatronik, HAW Hamburg', 'Mechatronics, HAW Hamburg'),
    team: T('Laborgruppe', 'Lab group'),
    result: T('Simulation stimmt mit analytischer Lösung überein', 'Simulation agrees with the analytical solution'),
    intro: T(
      'Zwei Labore in Simulink: ein gedämpfter Schwinger, den man auch von Hand lösen kann, und eine Gleichstrommaschine mit Strom- und Drehzahlregler. Der erste Teil klärt, wann man der Simulation im zweiten vertrauen darf.',
      'Two labs in Simulink: a damped oscillator that can also be solved by hand, and a DC machine with current and speed control. The first part shows when the simulation in the second can be trusted.'
    ),
    sections: [
      {
        h: T('Wenn die Schrittweite zu groß wird', 'When the step size gets too large'),
        blocks: [
          p('Masse 1 kg, Dämpfungsgrad 0,1, Eigenkreisfrequenz 50 rad/s. Die exakte Lösung ist bekannt. Vergrößern Sie die Schrittweite und beobachten Sie, wie ein einfaches Rechenverfahren erst ungenau und dann instabil wird.',
            'Mass 1 kg, damping ratio 0.1, natural frequency 50 rad/s. The exact solution is known. Increase the step size and watch how a simple integration method first becomes inaccurate and then unstable.'),
          lab('spring'),
        ],
      },
      {
        h: T('Kaskadenregelung der Gleichstrommaschine', 'Cascade control of the DC machine'),
        blocks: [
          p('Innen regelt der schnelle Stromregler, außen der Drehzahlregler. Eine Strombegrenzung schützt die Maschine beim Anlauf. Das Modell haben wir als Blockschaltbild, Übertragungsfunktion und im Zustandsraum aufgebaut.',
            'The fast current controller works on the inside, the speed controller on the outside. A current limit protects the machine during start-up. We built the model as block diagram, transfer function and in state space.'),
          fig('mtron_simulink', T('Stromregelkreis der Gleichstrommaschine in Simulink', 'Current control loop of the DC machine in Simulink'), T('Stromregelkreis in Simulink', 'Current control loop in Simulink')),
        ],
      },
    ],
    learned: [
      T('Modellbildung in Simulink', 'Modelling in Simulink'),
      T('Zustandsraum und Übertragungsfunktion', 'State space and transfer functions'),
      T('Numerische Stabilität', 'Numerical stability'),
      T('Kaskadenregelung elektrischer Antriebe', 'Cascade control of electric drives'),
    ],
  },

  'waschmaschine-schwingungsanalyse': {
    course: T('Praxisprojekt, HAW Hamburg', 'Practical project, HAW Hamburg'),
    team: T('Praxisprojekt', 'Practical project'),
    result: T('Drehzahl auf 0,4 % genau bestimmt', 'Speed determined to within 0.4%'),
    intro: T(
      'Bei welcher Schleuderdrehzahl schwingt eine Waschmaschine am wenigsten? Die Messung kam ohne Laborgerät aus: ein Smartphone mit Phyphox, der Rest ist Signalverarbeitung in MATLAB.',
      'At which spin speed does a washing machine vibrate the least? The measurement needed no lab equipment: a smartphone running Phyphox, and signal processing in MATLAB for the rest.'
    ),
    sections: [
      {
        h: T('Drehzahl und Obertöne', 'Speed and harmonics'),
        blocks: [
          p('Eine Umdrehung der Trommel erzeugt eine Grundfrequenz und viele Vielfache davon. In unserer Messung waren die neunte und die zwölfte Harmonische am stärksten. Der Regler zeigt, wo diese Frequenzen bei anderer Drehzahl lägen.',
            'One revolution of the drum creates a fundamental frequency and many multiples of it. In our measurement the ninth and twelfth harmonics were the strongest. The slider shows where these frequencies would be at a different speed.'),
          lab('harmonics'),
        ],
      },
      {
        h: T('So lief die Auswertung', 'How the evaluation worked'),
        blocks: [
          flow(
            [T('Aufnehmen', 'Record'), T('Geräusch der Maschine mit Phyphox bei verschiedenen Drehzahlen', 'Sound of the machine with Phyphox at different speeds')],
            [T('Zerlegen', 'Decompose'), T('Fourier-Transformation in MATLAB', 'Fourier transform in MATLAB')],
            [T('Gegenprüfen', 'Cross-check'), T('Autokorrelation mit einer Periode von 4,08 ms', 'Autocorrelation with a period of 4.08 ms')],
            [T('Vergleichen', 'Compare'), T('Gemessene mit eingestellter Drehzahl', 'Measured against selected speed')]
          ),
          facts(
            [T('1.400', '1,400'), T('Umdrehungen pro Minute eingestellt', 'revolutions per minute selected')],
            [T('23,44 Hz', '23.44 Hz'), T('gemessene Grundfrequenz', 'measured fundamental')],
            [T('1.406', '1,406'), T('Umdrehungen pro Minute berechnet', 'revolutions per minute calculated')]
          ),
        ],
      },
    ],
    learned: [
      T('Fourier-Analyse und Autokorrelation', 'Fourier analysis and autocorrelation'),
      T('Messungen mit einfachen Mitteln planen', 'Planning measurements with simple means'),
      T('Ergebnisse gegenprüfen', 'Cross-checking results'),
    ],
  },

  strompreisprognose: {
    course: T('Maschinelles Lernen und Datenanalyse, HAW Hamburg', 'Machine learning and data analysis, HAW Hamburg'),
    team: T('Eigener Bericht', 'Own report'),
    result: T('Note 1,3', 'Grade 1.3'),
    intro: T(
      'Der deutsche Day-Ahead-Markt von 2018 bis 2022: 35.083 Stundenwerte, dazwischen eine Pandemie und eine Energiekrise. Ein guter Datensatz, um zu sehen, was Modelle können und wann die Welt sich schneller ändert als sie.',
      'The German day-ahead market from 2018 to 2022: 35,083 hourly values, with a pandemic and an energy crisis in between. A good dataset for seeing what models can do and when the world changes faster than they do.'
    ),
    sections: [
      {
        h: T('Teuer oder günstig?', 'Expensive or cheap?'),
        blocks: [
          p('Acht Verfahren sollten vorhersagen, ob der Preis einer Stunde über dem Median liegt. Ausgerechnet das einfachste, Naive Bayes, schnitt am besten ab. Hier die vier stärksten nach Fläche unter der ROC-Kurve.',
            'Eight methods had to predict whether the price of an hour is above the median. The simplest one, naive Bayes, did best of all. Here are the four strongest by area under the ROC curve.'),
          lab('auc'),
        ],
      },
      {
        h: T('Wie viel kostet Strom morgen?', 'What will power cost tomorrow?'),
        blocks: [
          p('Für die eigentliche Prognose habe ich AR-, ARMA- und ARIMA-Modelle verglichen. K-Means suchte zusätzlich nach typischen Marktlagen, die Gruppen überlappen aber stark.',
            'For the actual forecast I compared AR, ARMA and ARIMA models. K-means additionally searched for typical market regimes, but the groups overlap strongly.'),
          facts(
            [T('9,78 €/MWh', '€9.78/MWh'), T('mittlerer Fehler (RMSE) des besten ARIMA-Modells', 'error (RMSE) of the best ARIMA model')],
            [T('0,135', '0.135'), T('Silhouettenwert bei fünf Clustern, also schwache Trennung', 'silhouette score for five clusters, a weak separation')],
            [T('2021', '2021'), T('Strukturbruch durch die Energiekrise', 'structural break caused by the energy crisis')]
          ),
          note('Modelle aus ruhigen Jahren übertragen sich nicht auf die Zeit nach dem Strukturbruch. Die Kennzahlen gelten für den untersuchten Zeitraum.',
            'Models from calm years do not transfer to the period after the structural break. The figures apply to the period examined.'),
        ],
      },
    ],
    learned: [
      T('Zeitreihenanalyse mit ACF und PACF', 'Time series analysis with ACF and PACF'),
      T('Klassifikation und ROC-Auswertung', 'Classification and ROC evaluation'),
      T('Clusteranalyse und PCA', 'Cluster analysis and PCA'),
      T('Modellannahmen hinterfragen', 'Questioning model assumptions'),
    ],
  },

  mauersteinspalter: {
    course: T('Methodische Produktentwicklung, HAW Hamburg', 'Methodical product development, HAW Hamburg'),
    team: teamOf(4),
    result: T('Eigene Variante auf Platz 2 mit 18 Punkten', 'Own variant in 2nd place with 18 points'),
    intro: T(
      'Auf der Baustelle sollen Mauersteine sauber und ohne Strom geteilt werden. Die Aufgabe klingt einfach. Methodisch wird sie erst, wenn man jede Funktion einzeln löst und sich nicht in die erste Idee verliebt.',
      'Bricks need to be split cleanly on site and without electricity. The task sounds simple. It becomes methodical once every function is solved separately and nobody falls in love with the first idea.'
    ),
    sections: [
      {
        h: T('Vom Bedarf zum Konzept', 'From need to concept'),
        blocks: [
          flow(
            [T('Anforderungen', 'Requirements'), T('Muss und Wunsch in einer Liste', 'Must-haves and wishes in one list')],
            [T('Funktionen', 'Functions'), T('Gesamtaufgabe in Teilfunktionen zerlegen', 'Break the task into sub-functions')],
            [T('Lösungen', 'Solutions'), T('Morphologischer Kasten und Galeriemethode', 'Morphological box and gallery method')],
            [T('Bewertung', 'Rating'), T('Varianten nach fünf Kriterien vergleichen', 'Compare variants using five criteria')]
          ),
          gallery(
            ['p_mpe2', T('CAD-Modell des Mauersteinspalters mit Exzenter-Hebel', 'CAD model of the brick splitter with eccentric lever')],
            ['p_mpe3r', T('Exzenterwelle und Hebel im Detail', 'Eccentric shaft and lever in detail')]
          ),
        ],
      },
      {
        h: T('Mein Beitrag', 'My contribution'),
        blocks: [
          p('Ich habe die Teilfunktion „Stein fixieren“ bearbeitet und die Variante Spaltstempel ausgearbeitet, einschließlich Kraftnachweis für 10 und 16 kN. In der Bewertung erreichte sie 18 Punkte und Platz zwei. Umgesetzt wurde der Exzenter-Hebel aus dem Team.',
            'I worked on the sub-function “hold the brick” and developed the splitting-punch variant, including the force verification for 10 and 16 kN. It scored 18 points and came second. The team went ahead with the eccentric lever.'),
        ],
      },
    ],
    learned: [
      T('Methodisches Konstruieren', 'Methodical design'),
      T('Varianten bewerten und auswählen', 'Rating and selecting variants'),
      T('Kraftnachweise führen', 'Verifying forces'),
      T('Eine eigene Idee loslassen können', 'Letting go of my own idea'),
    ],
  },

  'bohrvorrichtung-passfeder': {
    course: T('Konstruktion A, HAW Hamburg', 'Engineering design A, HAW Hamburg'),
    team: T('Eigene Zeichnungen', 'Own drawings'),
    result: T('Vollständiger Zeichnungssatz mit Stückliste', 'Complete set of drawings with parts list'),
    intro: T(
      'Bevor CAD alles gerade zieht, lohnt es sich, eine Baugruppe einmal komplett von Hand zu zeichnen. Wer Passungen und Schnitte selbst einträgt, versteht, warum sie dort stehen.',
      'Before CAD straightens everything out, it is worth drawing a complete assembly by hand once. If you enter fits and sections yourself, you understand why they are there.'
    ),
    sections: [
      {
        h: T('Bohrvorrichtung', 'Drill jig'),
        blocks: [
          p('Eine Klappe hält das Werkstück, Bohrbuchsen nach DIN 172 führen den Bohrer. Schnellspanngriffe machen das Einlegen schnell. Die Zeichnung zeigt die Klappe offen und geschlossen, zwei Schnitte und ein Detail im Maßstab 2:1. Dazu gehören eine Stückliste mit zwölf Positionen und die Passungen H7/m6.',
            'A hinged plate holds the workpiece, drill bushings to DIN 172 guide the drill. Quick clamps make loading fast. The drawing shows the plate open and closed, two sections and one detail at 2:1. It includes a parts list with twelve items and the H7/m6 fits.'),
          fig('kona', T('Handzeichnung der Bohrvorrichtung', 'Hand drawing of the drill jig'), T('Bohrvorrichtung, Handzeichnung', 'Drill jig, hand drawing')),
        ],
      },
      {
        h: T('Welle einer Laufkatze', 'Shaft of a trolley'),
        blocks: [
          p('Aus einem vorhandenen Bauteil habe ich durch Reverse Engineering die Zeichnung zurückgewonnen. Die Nabe sitzt mit Passfedern nach DIN 6885 auf der Welle.',
            'From an existing part I recovered the drawing by reverse engineering. The hub sits on the shaft with feather keys to DIN 6885.'),
          fig('kona_ab', T('Schnittzeichnung von Welle und Nabe mit Passfedern', 'Section drawing of shaft and hub with feather keys'), T('Welle-Nabe-Verbindung mit Passfedern', 'Shaft-hub connection with feather keys')),
        ],
      },
    ],
    learned: [
      T('Normgerechtes Zeichnen', 'Drawing to standard'),
      T('Passungen auswählen', 'Selecting fits'),
      T('Vorrichtungen konstruieren', 'Designing jigs'),
      T('Reverse Engineering', 'Reverse engineering'),
    ],
  },

  werkstoffpruefung: {
    course: T('Labor Werkstoffkunde, HAW Hamburg', 'Materials science lab, HAW Hamburg'),
    team: T('Laborversuche, eigene Protokolle', 'Lab experiments, own reports'),
    result: T('Eigenes Protokoll zur Härteprüfung', 'Own report on hardness testing'),
    intro: T(
      'Woran erkennt man, ob ein Bauteil hält? Im Labor haben wir Proben zerrissen, gedrückt und durchleuchtet. Danach weiß man, was ein Kennwert aussagt und was nicht.',
      'How do you know whether a part will hold? In the lab we tore, pressed and X-rayed samples. Afterwards you know what a material value tells you and what it does not.'
    ),
    sections: [
      {
        h: T('Zerstören, um zu verstehen', 'Destroying to understand'),
        blocks: [
          p('Zug- und Druckversuch liefern die Festigkeit, die Bruchfläche erzählt den Hergang. In meinem Protokoll habe ich Brinell, Vickers und Rockwell verglichen, dazu Mikrohärte und den Härteverlauf quer durch eine Schweißnaht.',
            'Tensile and compression tests provide the strength, the fracture surface tells the story. In my report I compared Brinell, Vickers and Rockwell, plus micro-hardness and the hardness profile across a weld.'),
          facts(
            [T('Brinell', 'Brinell'), T('Kugel, für weiche und grobkörnige Werkstoffe', 'ball, for soft and coarse-grained materials')],
            [T('Vickers', 'Vickers'), T('Diamantpyramide, auch für dünne Schichten', 'diamond pyramid, also for thin layers')],
            [T('Rockwell', 'Rockwell'), T('Eindringtiefe, schnell abzulesen', 'penetration depth, quick to read')]
          ),
        ],
      },
      {
        h: T('Fehler finden, ohne zu zerstören', 'Finding flaws without destroying'),
        blocks: [
          p('Magnetpulver macht Risse unter UV-Licht sichtbar. Ein Röntgenfilm zeigt Poren in der Schweißnaht, Ultraschall misst die Tiefe eines Fehlers über das Echo.',
            'Magnetic particles make cracks visible under UV light. An X-ray film shows pores in the weld, ultrasound measures the depth of a flaw through its echo.'),
          gallery(
            ['wsk_b', T('Magnetpulverprüfung unter UV-Licht', 'Magnetic particle inspection under UV light')],
            ['wsk_d', T('Röntgenfilm einer Schweißnaht am Leuchtkasten', 'X-ray film of a weld on a light box')]
          ),
        ],
      },
    ],
    learned: [
      T('Kennwerte ermitteln und einordnen', 'Determining and interpreting material values'),
      T('Härteprüfverfahren auswählen', 'Choosing hardness test methods'),
      T('Zerstörungsfreie Prüfung', 'Non-destructive testing'),
    ],
  },

  website: {
    course: T('Eigenes Webprojekt', 'Own web project'),
    team: T('Allein, mit KI-Werkzeugen', 'On my own, with AI tools'),
    result: T('Flüssig trotz Echtzeit-3D', 'Smooth despite real-time 3D'),
    intro: T(
      'Diese Seite ist selbst ein Projekt. Sie simuliert Regler, trainiert einen Lernalgorithmus und zeigt 3D-Baugruppen, ohne Server und ohne Video. Alles wird in Ihrem Browser gerechnet.',
      'This page is a project itself. It simulates controllers, trains a learning algorithm and shows 3D assemblies, without a server and without video. Everything is computed in your browser.'
    ),
    sections: [
      {
        h: T('Messen, ändern, wieder messen', 'Measure, change, measure again'),
        blocks: [
          p('Eine frühere Version ruckelte sichtbar. Statt zu raten, habe ich jeden Bereich in Bildern pro Sekunde vermessen und die Ursachen einzeln behoben.',
            'An earlier version stuttered visibly. Instead of guessing, every section was measured in frames per second and the causes were fixed one by one.'),
          lab('fps'),
          ul(
            T('Partikel im Titel werden in einer einzigen Zeichenfläche statt in vielen Elementen gezeichnet', 'Particles in the title are drawn on a single canvas instead of many elements'),
            T('Alles, was nicht sichtbar ist, steht still', 'Everything that is not visible stands still'),
            T('3D-Szenen zeichnen nur dann neu, wenn sich etwas ändert', '3D scenes only redraw when something changes'),
            T('3D-Code lädt erst kurz bevor er gebraucht wird', '3D code only loads shortly before it is needed'),
            T('Bohrkopf und Roboter sind Blender-Modelle, in denen jedes Teil seinen Weg beim Zerlegen mitbringt', 'Drill head and robot are Blender models in which every part carries its own path for the exploded view')
          ),
          note('Gemessen auf einem Laptop mit integrierter Grafik (Intel Iris Xe) und 144-Hz-Bildschirm. Auf anderen Geräten weichen die Werte ab.',
            'Measured on a laptop with integrated graphics (Intel Iris Xe) and a 144 Hz display. Values differ on other devices.'),
        ],
      },
      {
        h: T('Webseiten auch für andere', 'Websites for others too'),
        blocks: [
          p('Unter dem Namen Interface Studios war ich von Februar 2025 bis Januar 2026 selbstständig und habe Websites mit React entwickelt und auf Vercel betrieben, einschließlich Kundengewinnung in Hamburg, Hannover und Bremen.',
            'Under the name Interface Studios I was self-employed from February 2025 to January 2026, developing websites with React and running them on Vercel, including client acquisition in Hamburg, Hanover and Bremen.'),
        ],
      },
    ],
    learned: [
      T('React und Three.js', 'React and Three.js'),
      T('Leistung messen und verbessern', 'Measuring and improving performance'),
      T('Interaktion gestalten', 'Interaction design'),
      T('KI-Werkzeuge gezielt einsetzen', 'Using AI tools deliberately'),
    ],
  },
};

export default content;
