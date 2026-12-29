import { useState, useEffect, useMemo, lazy, memo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { scrollToSection } from '../../hooks/useSmoothScroll';
import Safe from '../ui/Safe';
import styles from './Hero.module.css';

const LiquidEther = lazy(() => import('../ui/LiquidEther'));
const ParticleTextTitle = lazy(() => import('../ui/ParticleTextTitle'));

const greetings = [
  'Hallo', 'Hello', 'Bonjour', 'Hola', 'Ciao',
  'Olá', 'Привет', '你好', 'こんにちは', '안녕하세요',
  'مرحبا', 'Merhaba', 'Γειά σου', 'Hej', 'Salut'
];

const Hero = () => {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [currentGreeting, setCurrentGreeting] = useState(0);
  const [isChanging, setIsChanging] = useState(false);

  const liquidColors = useMemo(() => {
    return theme === 'dark'
      ? ['#d8c3a1', '#cdb48d', '#bfa278']
      : ['#cfd4da', '#aeb5bf', '#d9c7a8'];
  }, [theme]);

  const liquidStyle = useMemo(() => ({
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: -1
  }), []);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsChanging(true);
      setTimeout(() => {
        setCurrentGreeting((prev) => (prev + 1) % greetings.length);
        setIsChanging(false);
      }, 200);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  const goTo = (id) => {
    scrollToSection(id);
  };

  return (
    <section id="hero" className={styles.hero}>
      <Safe fallback={null}>
        <LiquidEther
          colors={liquidColors}
          mouseForce={30}
          cursorSize={100}
          isViscous={false}
          autoDemo={true}
          autoSpeed={0.3}
          autoIntensity={1.5}
          isBounce={false}
          resolution={0.25}
          iterationsPoisson={16}
          iterationsViscous={16}
          style={liquidStyle}
        />
      </Safe>
      <div className="container">
        <div className={styles.greeting}>
          <span className={`${styles.greetingText} ${isChanging ? styles.changing : ''}`}>
            {greetings[currentGreeting]}
          </span>
        </div>

        <h1 className={styles.title} aria-label="DESIGN X ENGINEERING">
          <Safe fallback={null}>
            <ParticleTextTitle theme={theme} />
          </Safe>
        </h1>

        <div className={styles.meta}>
          <div className={styles.actions}>
            <button type="button" className="btn btn-primary" onClick={() => goTo('work')}>{t('viewCases')}</button>
            <button type="button" className={styles.availabilityGlassWrap} onClick={() => goTo('contact')}>
              <span className={styles.availabilityGlassPill}>
                <span className={styles.availabilityGlassText}>
                  <span className={styles.statusDot} />
                  <span>{t('available')}</span>
                </span>
              </span>
              <span className={styles.availabilityGlassShadow} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default memo(Hero);
