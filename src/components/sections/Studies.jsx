import { useLanguage } from '../../context/LanguageContext';
import CaseExplorer from '../home/CaseExplorer';
import StudiesIntro from './StudiesIntro';
import styles from './Studies.module.css';

const LEAD = {
  de: 'Maschinenbau und Produktion an der HAW Hamburg, seit September 2022. Hier stehen alle Fallstudien nach Fachgebiet, dazu die übrigen Module und meine eigenen Projekte.',
  en: 'Mechanical engineering and production at HAW Hamburg, since September 2022. Here are all case studies by field, plus the remaining courses and my own projects.',
  tr: 'HAW Hamburg’da makine mühendisliği ve üretim, Eylül 2022’den beri. Alanlara göre tüm vaka çalışmaları, diğer dersler ve kendi projelerim burada.',
};

const Studies = () => {
  const { language } = useLanguage();
  return (
    <section id="studies" className={styles.studies}>
      <StudiesIntro />
      <div className={`container ${styles.inner}`}>
        <p className="section-lead">{LEAD[language]}</p>
        <CaseExplorer />
      </div>
    </section>
  );
};

export default Studies;
