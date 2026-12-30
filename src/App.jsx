import { lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import Sidebar from './components/layout/Sidebar';
import Hero from './components/sections/Hero';
import DecryptedText from './components/ui/DecryptedText';
import WelcomeLoader from './components/ui/WelcomeLoader';
import Safe from './components/ui/Safe';
import GlobalCursor from './components/ui/GlobalCursor';
import useSmoothScroll, { jumpTo, scrollToSection } from './hooks/useSmoothScroll';
import useHashRoute, { homeScroll, navigate } from './hooks/useHashRoute';
import { LEAD } from './data/assembly';
import { drillHead, robot } from './data/machines';
import { modelUrl } from './data/models';
import './styles/variables.css';
import './styles/global.css';
import './styles/animations.css';

const AboutTransition = lazy(() => import('./components/sections/AboutTransition'));
const loadMachineStory = () => import('./components/home/MachineStory');
const MachineStory = lazy(loadMachineStory);
const FeaturedProjects = lazy(() => import('./components/home/FeaturedProjects'));
const LabSection = lazy(() => import('./components/home/LabSection'));
const Studies = lazy(() => import('./components/sections/Studies'));
const Profile = lazy(() => import('./components/home/Profile'));
const PrivateArea = lazy(() => import('./components/home/PrivateArea'));
const Contact = lazy(() => import('./components/sections/Contact'));
const Footer = lazy(() => import('./components/layout/Footer'));
const CasePage = lazy(() => import('./components/case/CasePage'));

function App() {
  const { slug } = useHashRoute();
  // A direct link to a case study opens without the intro and without the home page behind it.
  const [showLoader, setShowLoader] = useState(!slug);
  const [revealApp, setRevealApp] = useState(Boolean(slug));
  const homeVisited = useRef(false);
  if (!slug) homeVisited.current = true;
  const previous = useRef(slug);

  useSmoothScroll();

  useLayoutEffect(() => {
    if (previous.current === slug) return;
    const cameFromCase = Boolean(previous.current);
    previous.current = slug;
    if (slug) {
      jumpTo(0);
    } else if (cameFromCase) {
      ScrollTrigger.refresh();
      jumpTo(homeScroll.current);
    }
  }, [slug]);

  // The first machine loads behind the intro, so it is there before anyone can scroll to it.
  useEffect(() => {
    if (slug || navigator.connection?.saveData) return;
    // At once, the code that shows them takes longer. The campus is the largest model and comes right after.
    fetch(drillHead.url).then((r) => r.arrayBuffer()).then(() => fetch(modelUrl('campus'))).catch(() => {});
    loadMachineStory().then(() => import('./components/three/ExplodeModel')).then((module) => module.default.preload(drillHead.url)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetches the other large models while the visitor reads the first screens.
  useEffect(() => {
    if (!revealApp || slug || navigator.connection?.saveData) return undefined;
    const timer = window.setTimeout(() => {
      [robot.url, modelUrl('vault-door')].forEach((url) => fetch(url, { priority: 'low' }).catch(() => {}));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [revealApp, slug]);

  const goTo = useCallback((id) => {
    if (previous.current) navigate('');
    scrollToSection(id);
  }, []);

  const backToCases = useCallback(() => {
    const known = homeScroll.current > 0;
    navigate('');
    if (!known) scrollToSection('fallstudien');
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        {showLoader && !slug && (
          <WelcomeLoader onComplete={() => setRevealApp(true)} onFinished={() => setShowLoader(false)} />
        )}

        <div
          className="app"
          style={{
            opacity: revealApp ? 1 : 0,
            pointerEvents: revealApp ? 'auto' : 'none',
            transition: 'opacity 260ms ease',
          }}
        >
          <GlobalCursor />
          <button type="button" className="credit-link" onClick={() => goTo('hero')}>
            <DecryptedText
              text="© Code by Can Yildiz"
              speed={50}
              maxIterations={15}
              sequential
              revealDirection="start"
              className="credit-char"
              parentClassName="credit-text"
              animateOn="both"
            />
          </button>

          <Sidebar onNavigate={goTo} caseOpen={Boolean(slug)} />

          <main>
            {homeVisited.current && (
              <div style={slug ? { display: 'none' } : undefined}>
                <Hero />
                {revealApp && (
                  <>
                    <Safe><AboutTransition /></Safe>
                    <Safe><MachineStory machine={drillHead} tail={LEAD} early={1200} /></Safe>
                    <Safe><FeaturedProjects /></Safe>
                    <Safe><Studies /></Safe>
                    <Safe><MachineStory machine={robot} early={2700} /></Safe>
                    <Safe><LabSection /></Safe>
                    <Safe><Profile /></Safe>
                    <Safe><PrivateArea /></Safe>
                    <Safe><Contact /></Safe>
                  </>
                )}
              </div>
            )}
            {slug && (
              <Safe fallback={<div style={{ minHeight: '100vh' }} />}>
                <CasePage key={slug} slug={slug} onBack={backToCases} />
              </Safe>
            )}
          </main>
          {revealApp && (
            <Safe fallback={null}>
              <Footer onNavigate={goTo} />
            </Safe>
          )}
        </div>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
