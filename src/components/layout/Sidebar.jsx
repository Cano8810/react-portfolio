import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiActivity, FiAward, FiBook, FiFolder, FiHome, FiLock, FiMail, FiMenu, FiMoon, FiSettings, FiSun, FiUser, FiX } from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import MetallicPaint from '../ui/MetallicPaint';
import Glass from './Glass';
import styles from './Sidebar.module.css';

const SECTIONS = ['hero', 'about', 'work', 'studies', 'lab', 'profile', 'vault', 'contact'];
// The two 3D stories belong to the section they lead into
const PART_OF = { maschine: 'work', roboter: 'lab' };
const WATCHED = [...SECTIONS, ...Object.keys(PART_OF)];

const Sidebar = ({ onNavigate, caseOpen }) => {
  const { theme, toggleTheme } = useTheme();
  const { language, changeLanguage, t, languages } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1025px)').matches);
  const [section, setSection] = useState('hero');
  const [over, setOver] = useState('page');

  const updateSidebarWidthVar = (width) => {
    const px = typeof width === 'number' ? `${width}px` : width;
    document.documentElement.style.setProperty('--sidebar-width-current', px);
  };

  useEffect(() => {
    const applySidebarState = () => {
      const isDesktop = window.matchMedia('(min-width: 1025px)').matches;
      setDesktop(isDesktop);
      document.documentElement.setAttribute(
        'data-sidebar-expanded',
        isDesktop && isOpen ? 'true' : 'false'
      );
      if (!isDesktop) {
        updateSidebarWidthVar('60px');
      }
    };

    applySidebarState();
    window.addEventListener('resize', applySidebarState);

    return () => {
      window.removeEventListener('resize', applySidebarState);
      document.documentElement.setAttribute('data-sidebar-expanded', 'false');
      updateSidebarWidthVar('60px');
    };
  }, [isOpen]);

  // Marks the section in the middle of the screen. Sections load lazily, so look for new ones.
  useEffect(() => {
    if (caseOpen) return undefined;
    const seen = new Set();
    const crossing = new Set();
    const zones = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => { crossing[isIntersecting ? 'add' : 'delete'](target); });
      // Sections may overlap while one slides over the other: the later one lies on top
      const [top] = [...crossing].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1));
      if (top) setSection(PART_OF[top.id] || top.id);
    }, { rootMargin: '-50% 0px -50% 0px' });
    // Areas marked data-dark-zone stay anthracite in both themes, so the glass turns dark above them
    const dark = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => { zones[isIntersecting ? 'add' : 'delete'](target); });
      setOver(zones.size ? 'dark' : 'page');
    }, { rootMargin: '-50% 0px -50% 0px' });
    const collect = () => {
      document.querySelectorAll('[data-dark-zone]').forEach((el) => {
        if (!seen.has(el)) { seen.add(el); dark.observe(el); }
      });
      WATCHED.forEach((id) => {
        const el = document.getElementById(id);
        if (el && !seen.has(id)) { seen.add(id); observer.observe(el); }
      });
      if (WATCHED.every((id) => seen.has(id))) window.clearInterval(timer);
    };
    const timer = window.setInterval(collect, 600);
    collect();
    return () => { window.clearInterval(timer); observer.disconnect(); dark.disconnect(); setOver('page'); };
  }, [caseOpen]);

  const icons = { hero: FiHome, about: FiUser, work: FiFolder, lab: FiActivity, studies: FiBook, profile: FiAward, vault: FiLock, contact: FiMail };
  const links = SECTIONS.map((id) => ({ targetId: id, label: t(id === 'hero' ? 'home' : id), icon: icons[id] }));
  const current = caseOpen ? 'work' : section;

  const handleLinkClick = (targetId) => {
    if (!desktop) setIsOpen(false);
    onNavigate(targetId);
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        className={styles.mobileMenuButton}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={t('toggleMenu')}
        aria-expanded={isOpen}
      >
        {isOpen ? <FiX size={24} /> : <FiMenu size={24} />}
      </button>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.nav
        className={styles.sidebar}
        data-over={desktop ? over : 'page'}
        initial={false}
        animate={{
          width: isOpen || !desktop ? 280 : 60,
          x: desktop || isOpen ? 0 : -350,
        }}
        inert={desktop || isOpen ? undefined : ''}
        onUpdate={(latest) => {
          if (typeof latest.width === 'number') {
            updateSidebarWidthVar(latest.width);
          }
        }}
        onMouseEnter={() => desktop && setIsOpen(true)}
        onMouseLeave={() => desktop && setIsOpen(false)}
        onFocus={(event) => desktop && event.target.matches(':focus-visible') && setIsOpen(true)}
        onBlur={(event) => desktop && !event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover') && setIsOpen(false)}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <Glass />
        <div className={styles.sidebarContent}>
          {/* Logo / Brand */}
          <div className={styles.brand}>
            <div className={styles.logo} style={isOpen ? (desktop ? { width: 260, height: 160 } : { width: 84, height: 52 }) : undefined}>
              <MetallicPaint
                imageSrc="/Unterschrift.png"
                lightColor="#ffffff"
                darkColor="#000000"
                tintColor="#feb3ff"
                speed={0.3}
                scale={4}
                brightness={2}
                contrast={0.5}
                liquid={0.75}
                blur={0.001}
                patternSharpness={5}
              />
            </div>
            <AnimatePresence>
              {isOpen && desktop && (
                <motion.span
                  className={styles.brandText}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  Portfolio
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {/* Navigation Links */}
          <div className={styles.links}>
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <button
                  key={link.targetId}
                  type="button"
                  className={styles.link}
                  onClick={() => handleLinkClick(link.targetId)}
                  aria-label={link.label}
                  aria-current={current === link.targetId ? 'true' : undefined}
                >
                  <Icon className={styles.linkIcon} size={20} />
                  <AnimatePresence>
                    {isOpen && (
                      <motion.span
                        className={styles.linkText}
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: 'auto' }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        {link.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              );
            })}
          </div>

          {/* Settings Section */}
          <div className={styles.settingsSection}>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={styles.settingsButton}
              aria-label={t('settings')}
              aria-expanded={showSettings && isOpen}
            >
              <FiSettings className={`${styles.linkIcon} ${showSettings ? styles.rotating : ''}`} size={20} />
              <AnimatePresence>
                {isOpen && (
                  <motion.span
                    className={styles.linkText}
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {t('settings')}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <AnimatePresence>
              {showSettings && isOpen && (
                <motion.div
                  className={styles.settingsPanel}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {/* Theme Toggle */}
                  <div className={styles.settingItem}>
                    <div className={styles.themeToggleGroup}>
                      <button
                        onClick={() => theme !== 'light' && toggleTheme()}
                        className={`${styles.themeOption} ${theme === 'light' ? styles.active : ''}`}
                      >
                        <FiSun size={16} />
                        <span>{t('lightMode')}</span>
                      </button>
                      <button
                        onClick={() => theme !== 'dark' && toggleTheme()}
                        className={`${styles.themeOption} ${theme === 'dark' ? styles.active : ''}`}
                      >
                        <FiMoon size={16} />
                        <span>{t('darkMode')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Language Selector */}
                  <div className={styles.settingItem}>
                    <div className={styles.languageList}>
                      {languages.map((lang) => (
                        <button
                          key={lang.code}
                          onClick={() => changeLanguage(lang.code)}
                          lang={lang.code}
                          aria-pressed={language === lang.code}
                          className={`${styles.languageOption} ${language === lang.code ? styles.active : ''}`}
                        >
                          <span>{lang.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.nav>
    </>
  );
};

export default Sidebar;
