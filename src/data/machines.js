import { modelUrl } from './models';
import T from './T.js';

/* The two Blender models with the texts of their scroll sections.
   keys: [scroll progress, { cut, explode, yaw, spin }], interpolated in between. */
export const drillHead = {
  id: 'maschine',
  url: modelUrl('drill-head'),
  slug: 'mehrspindelbohrkopf',
  side: 'left',
  camera: { position: [0, 2.5, 8.6], fov: 36 },
  aspect: [0.85, 0.8],
  fit: [0.0185, 0.0104],
  centre: [14, 26],
  aria: T('3D-Modell eines Mehrspindelbohrkopfs, das sich beim Scrollen in seine Einzelteile zerlegt', '3D model of a four-spindle drill head that comes apart while scrolling', 'Kaydırırken parçalarına ayrılan dört milli matkap başlığının 3B modeli'),
  keys: [
    [0, { cut: 0, explode: 0, yaw: -0.75, spin: 0 }],
    [0.16, { cut: 0, explode: 0, yaw: -0.4, spin: 0 }],
    [0.32, { cut: 1, explode: 0, yaw: 0.12, spin: 0 }],
    [0.52, { cut: 1, explode: 0, yaw: 0.3, spin: 1.3 }],
    [0.84, { cut: 1, explode: 1, yaw: -0.42, spin: 0.5 }],
    [1, { cut: 1, explode: 1, yaw: -0.5, spin: 0.5 }],
  ],
  steps: [
    { h: T('Ein Antrieb, vier Bohrungen', 'One drive, four holes', 'Tek tahrik, dört delik'), p: T('Dieser Bohrkopf setzt vier Löcher in einem Hub. Wir entwickeln ihn zu viert im Modul Konstruktion B.', 'This drill head makes four holes in one stroke. Four of us are developing it in the course Engineering design B.', 'Bu başlık tek hamlede dört delik açar. Konstruktion B dersinde dört kişi geliştiriyoruz.') },
    { h: T('Der Schnitt zeigt das Getriebe', 'The section reveals the gearbox', 'Kesit dişli kutusunu gösterir'), p: T('Eine Welle treibt über das mittlere Zahnrad vier Spindeln an. Reibrad und Zahnrad haben wir verglichen, umgesetzt wird das Zahnrad.', 'One shaft drives four spindles through the central gear. We compared friction wheel and gear and chose the gear.', 'Bir mil, ortadaki dişli üzerinden dört iş milini döndürür. Sürtünme çarkı ile dişliyi karşılaştırdık, dişliyi seçtik.') },
    { h: T('Gleiche Zähne, gleiche Drehzahl', 'Equal teeth, equal speed', 'Eşit diş, eşit devir'), p: T('Alle Räder haben 32 Zähne. Die Spindeln laufen so schnell wie der Antrieb, nur in Gegenrichtung.', 'Every gear has 32 teeth. The spindles turn as fast as the drive, only in the opposite direction.', 'Her dişlide 32 diş var. Miller tahrikle aynı hızda, ters yönde döner.') },
    { h: T('Bis zur letzten Schraube', 'Down to the last screw', 'Son vidaya kadar'), p: T('Wellen und Lager dimensionieren wir aus Vorschubkraft und Bohrmoment. Dazu kommen Passfedern, Dichtungen und das Gehäuse.', 'We size shafts and bearings from feed force and drilling torque. Feather keys, seals and the housing follow.', 'Milleri ve yatakları ilerleme kuvveti ve delme momentinden boyutlandırıyoruz. Ardından kamalar, keçeler ve gövde geliyor.') },
  ],
  labels: [
    { node: 'cover_back', side: 'right', at: [0.82, 0.55, 1], text: T('Lagerdeckel', 'Bearing cover', 'Yatak kapağı') },
    { node: 'drive_shaft', side: 'left', text: T('Antriebswelle', 'Drive shaft', 'Tahrik mili') },
    { node: 'housing_back', side: 'right', at: [0.88, 0.45, 1], text: T('Gehäuse', 'Housing', 'Gövde') },
    { node: 'spindle_gear_2', side: 'left', text: T('Zahnrad', 'Gear', 'Dişli') },
    { node: 'spindle_bearing_low_0', side: 'right', text: T('Kugellager', 'Ball bearing', 'Bilyalı yatak') },
    { node: 'spindle_seal_2', side: 'left', text: T('Dichtring', 'Shaft seal', 'Mil keçesi') },
  ],
  groups: [
    ['housing', T('Gehäuse', 'Housing', 'Gövde')],
    ['gear', T('Zahnräder', 'Gears', 'Dişliler')],
    ['bearing', T('Lager', 'Bearings', 'Yataklar')],
    ['shaft', T('Wellen', 'Shafts', 'Miller')],
  ],
};

export const robot = {
  id: 'roboter',
  url: modelUrl('robot'),
  slug: 'autonome-navigation',
  side: 'right',
  camera: { position: [0, 4.4, 8.2], fov: 34 },
  aspect: [0.85, 1.05],
  fit: [0.0125, 0.0077],
  centre: [60, 112],
  aria: T('3D-Modell unseres TurtleBot, das sich beim Scrollen in seine Ebenen zerlegt', '3D model of our TurtleBot that separates into its layers while scrolling', 'Kaydırırken katmanlarına ayrılan TurtleBot’umuzun 3B modeli'),
  keys: [
    [0, { cut: 0, explode: 0, yaw: 0.9, spin: 2 }],
    [0.12, { cut: 0, explode: 0, yaw: 0.6, spin: 2 }],
    [0.36, { cut: 0, explode: 0.55, yaw: 0.35, spin: 2 }],
    [0.56, { cut: 0, explode: 0.9, yaw: -0.45, spin: 1 }],
    [0.76, { cut: 0, explode: 1, yaw: -0.75, spin: 3 }],
    [0.9, { cut: 0, explode: 1, yaw: -0.4, spin: 1 }],
    [1, { cut: 0, explode: 1, yaw: -0.36, spin: 1 }],
  ],
  steps: [
    { h: T('Dieser Roboter findet sein Ziel selbst', 'This robot finds its own way', 'Bu robot hedefini kendi bulur'), p: T('Auf einem Feld von drei mal drei Metern fährt er eine vorgegebene Pose an, ohne Fernsteuerung.', 'On a three by three metre field it drives to a given pose without remote control.', 'Üç metreye üç metrelik alanda verilen konuma uzaktan kumanda olmadan gider.') },
    { h: T('Sehen', 'Seeing', 'Görmek'), focus: ['sensor'], p: T('Der LiDAR misst Abstände zu den Wänden, die Kamera erkennt ArUco-Marker. Daraus entstehen Karte und Position.', 'The LiDAR measures distances to the walls, the camera detects ArUco markers. Together they give map and position.', 'LiDAR duvarlara olan mesafeyi ölçer, kamera ArUco işaretlerini tanır. Harita ve konum böyle oluşur.') },
    { h: T('Rechnen', 'Computing', 'Hesaplamak'), focus: ['compute', 'control'], p: T('Der Raspberry Pi plant die Bahn. Die OpenCR-Platine rechnet sie in Geschwindigkeiten für beide Räder um.', 'The Raspberry Pi plans the path. The OpenCR board converts it into speeds for both wheels.', 'Raspberry Pi yolu planlar. OpenCR kartı bunu iki tekerleğin hızına çevirir.') },
    { h: T('Fahren', 'Driving', 'Sürmek'), focus: ['drive', 'energy'], p: T('Zwei Dynamixel-Motoren regeln Strom, Geschwindigkeit und Position. Der Akku versorgt alles.', 'Two Dynamixel motors control current, speed and position. The battery supplies everything.', 'İki Dynamixel motoru akım, hız ve konumu düzenler. Batarya hepsini besler.') },
    { h: T('Nach vier Laboren fährt er allein', 'After four labs it drives alone', 'Dört laboratuvardan sonra kendi sürüyor'), p: T('Die Fallstudie führt von der ersten Transformationsmatrix bis zur Fahrt am echten Roboter, mit eigenen Messdaten.', 'The case study leads from the first transformation matrix to the drive on the real robot, with our own data.', 'Vaka çalışması, ilk dönüşüm matrisinden gerçek robottaki sürüşe kadar kendi ölçüm verilerimizle anlatıyor.') },
  ],
  labels: [
    { node: 'lidar_head', side: 'right', text: T('LiDAR', 'LiDAR') },
    { node: 'camera', side: 'left', small: 'right', text: T('Kamera', 'Camera', 'Kamera') },
    { node: 'opencr', side: 'left', text: T('OpenCR', 'OpenCR') },
    { node: 'raspberry', side: 'right', text: T('Raspberry Pi', 'Raspberry Pi') },
    { node: 'battery', side: 'left', text: T('Akku', 'Battery', 'Batarya') },
    { node: 'wheel_r', side: 'right', text: T('Dynamixel-Antrieb', 'Dynamixel drive', 'Dynamixel tahrik') },
  ],
  groups: [
    ['sensor', T('Sensoren', 'Sensors', 'Sensörler')],
    ['compute', T('Raspberry Pi', 'Raspberry Pi')],
    ['control', T('OpenCR', 'OpenCR')],
    ['drive', T('Antrieb', 'Drive', 'Tahrik')],
    ['energy', T('Akku', 'Battery', 'Batarya')],
  ],
};
