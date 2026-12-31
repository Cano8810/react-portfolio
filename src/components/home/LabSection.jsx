import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import T from '../../data/T.js';
import CaseLink from '../case/CaseLink';
import Lab from '../labs';
import s from './LabSection.module.css';

const TXT = {
  de: { title: 'Selbst ausprobieren', lead: 'Einen Roboter durch Hindernisse schicken, ein Getriebe zusammensetzen, einen Regler einstellen: Diese Versuche stammen aus meinen Projekten und rechnen live in Ihrem Browser.', list: 'Versuch auswählen' },
  en: { title: 'Try it yourself', lead: 'Send a robot through obstacles, put a gearbox together, tune a controller: these experiments come from my projects and compute live in your browser.', list: 'Choose an experiment' },
  tr: { title: 'Kendiniz deneyin', lead: 'Bir robotu engellerin arasından geçirin, bir dişli kutusu kurun, bir regülatör ayarlayın: bu deneyler projelerimden geliyor ve tarayıcınızda canlı hesaplanıyor.', list: 'Deney seçin' },
};

const experiments = [
  { id: 'drive', slug: 'autonome-navigation', name: T('Roboter ans Ziel schicken', 'Send the robot to a target', 'Robotu hedefe gönder') },
  { id: 'gears', slug: 'mehrspindelbohrkopf', name: T('Getriebe zusammenbauen', 'Assemble the gearbox', 'Dişli kutusunu kur') },
  { id: 'lidar', slug: 'autonome-navigation', name: T('Laserscans zur Karte', 'Laser scans to map', 'Lazer taramalarından harita') },
  { id: 'pid', slug: 'regelungstechnik', name: T('PID-Regler', 'PID controller', 'PID regülatörü') },
  { id: 'hanoi', slug: 'raspberry-pi-q-learning', name: T('Lernender Agent', 'Learning agent', 'Öğrenen ajan') },
  { id: 'part', slug: 'cnc-fertigung', name: T('Vermessenes Frästeil', 'Measured milled part', 'Ölçülmüş freze parçası') },
  { id: 'harmonics', slug: 'waschmaschine-schwingungsanalyse', name: T('Frequenzanalyse', 'Frequency analysis', 'Frekans analizi') },
  { id: 'spring', slug: 'antriebsregelung-simulink', name: T('Schrittweite der Simulation', 'Simulation step size', 'Simülasyon adım boyu') },
];

export default function LabSection() {
  const { language, l, t: tr } = useLanguage();
  const t = TXT[language];
  const [active, setActive] = useState(experiments[0]);

  const onKeyDown = (event) => {
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = experiments[(experiments.indexOf(active) + move + experiments.length) % experiments.length];
    setActive(next);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  return (
    <section id="lab" className={s.section}>
      <div className={`container ${s.inner}`}>
        <h2 className="section-title">{t.title}</h2>
        <p className="section-lead">{t.lead}</p>
        <div className={s.layout}>
          <div className={s.tabs} role="tablist" aria-label={t.list} aria-orientation="vertical" onKeyDown={onKeyDown}>
            {experiments.map((entry) => (
              <button
                key={entry.id}
                id={`tab-${entry.id}`}
                type="button"
                role="tab"
                aria-selected={entry === active}
                aria-controls="lab-panel"
                tabIndex={entry === active ? 0 : -1}
                onClick={() => setActive(entry)}
              >
                {l(entry.name)}
              </button>
            ))}
          </div>
          <div id="lab-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`} className={s.panel}>
            <Lab key={active.id} id={active.id} early={4300} />
            <CaseLink slug={active.slug} className={s.more}>{tr('readCase')}</CaseLink>
          </div>
        </div>
      </div>
    </section>
  );
}
