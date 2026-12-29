import { IconArrowUp } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { content } from '../../data/content';
import styles from './Footer.module.css';

const TXT = {
  de: { top: 'Zum Seitenanfang', built: 'Gestaltet und programmiert mit React, Three.js und Blender.' },
  en: { top: 'Back to top', built: 'Designed and built with React, Three.js and Blender.' },
  tr: { top: 'Sayfa başına dön', built: 'React, Three.js ve Blender ile tasarlandı ve geliştirildi.' },
};

export default function Footer({ onNavigate }) {
  const { language } = useLanguage();
  const t = TXT[language];
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.content}`}>
        <p><strong>Can Yildiz</strong> {t.built}</p>
        <a href={`mailto:${content.contact.email}`}>{content.contact.email}</a>
        <button type="button" className="btn" onClick={() => onNavigate('hero')}>{t.top} <IconArrowUp size={18} aria-hidden="true" /></button>
      </div>
    </footer>
  );
}
