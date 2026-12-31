import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import SplitType from 'split-type';
import { useLanguage } from '../../context/LanguageContext';
import styles from './AboutTransition.module.css';

gsap.registerPlugin(ScrollTrigger);

const AboutTransition = () => {
  const { language } = useLanguage();
  const sectionRef = useRef(null);
  const titleRef = useRef(null);
  const textRef = useRef(null);

  const personalParagraphsDe = [
    'Ich wuchs als Sohn eines Maschinenbauingenieurs auf, der durch seine Arbeit in der automobilen Sicherheitstechnik Leben rettete. Seine Projekte und seine Begeisterung für Technik prägten mich früh. Schon als Kind reparierte ich Spielzeuge, zerlegte Konsolen und baute gemeinsam mit ihm Motorräder um. Mich faszinierte es, aus Einzelteilen etwas Eigenes zu erschaffen.',
    'Filme wie Iron Man, Interstellar und Der Marsianer weckten zusätzlich meine Begeisterung für Wissenschaft und Zukunftstechnologien. Meine Mutter wiederum brachte mir die kreative Seite näher. Durch Design, Klavier und die Musik von Hans Zimmer entdeckte ich meine Leidenschaft für das Komponieren. Ich verstand, dass Kreativität und Technik zusammengehören.',
    'Besonders Physik und Mathematik eröffneten mir eine neue Perspektive auf die Welt. Ich wollte nicht nur verstehen, wie Dinge funktionieren, sondern warum. Mit dem Aufkommen künstlicher Intelligenz erkannte ich schließlich eine Revolution, die ich aktiv mitgestalten wollte. Ich entschied mich für Robotik und angewandte KI, begann zu programmieren und eigene Projekte zu entwickeln.',
    'Heute lebe ich zwischen Technologie und Musik, analytischem Denken und kreativer Vision. Mein Wissensdurst ist ungebrochen. Mich treibt der Wunsch an, aus Ideen Realität zu machen.',
    'Ich wurde geschaffen, um zu erschaffen.'
  ];

  const personalParagraphsEn = [
    'I grew up as the son of a mechanical engineer whose work in automotive safety technology saved lives. His projects and his enthusiasm for technology shaped me early. Even as a child I repaired toys, took consoles apart and rebuilt motorcycles together with him. I was fascinated by creating something of my own out of individual parts.',
    'Films like Iron Man, Interstellar and The Martian further sparked my enthusiasm for science and future technologies. My mother, in turn, introduced me to the creative side. Through design, piano and the music of Hans Zimmer I discovered my passion for composing. I understood that creativity and technology belong together.',
    'Physics and mathematics in particular opened up a new perspective on the world for me. I wanted to understand not only how things work, but why. With the rise of artificial intelligence I finally recognised a revolution that I wanted to help shape. I chose robotics and applied AI, started programming and developing my own projects.',
    'Today I live between technology and music, analytical thinking and creative vision. My thirst for knowledge is unbroken. I am driven by the wish to turn ideas into reality.',
    'I was created to create.'
  ];

  const personalParagraphsTr = [
    'Otomotiv güvenlik teknolojisindeki çalışmalarıyla hayat kurtaran bir makine mühendisinin oğlu olarak büyüdüm. Projeleri ve tekniğe olan tutkusu beni erken yaşta şekillendirdi. Daha çocukken oyuncakları tamir ediyor, konsolları söküyor ve onunla birlikte motosikletleri yeniden yapıyordum. Tek tek parçalardan kendime ait bir şey yaratmak beni büyülüyordu.',
    "Iron Man, Interstellar ve Marslı gibi filmler bilime ve geleceğin teknolojilerine olan ilgimi daha da artırdı. Annem ise beni yaratıcı yönle tanıştırdı. Tasarım, piyano ve Hans Zimmer'in müziği sayesinde beste yapma tutkumu keşfettim. Yaratıcılık ile tekniğin birbirine ait olduğunu anladım.",
    'Özellikle fizik ve matematik bana dünyaya yeni bir bakış açısı kazandırdı. Yalnızca şeylerin nasıl çalıştığını değil, neden çalıştığını da anlamak istedim. Yapay zekanın yükselişiyle, aktif olarak şekillendirmek istediğim bir devrimi fark ettim. Robotik ve uygulamalı yapay zekayı seçtim, programlamaya ve kendi projelerimi geliştirmeye başladım.',
    'Bugün teknoloji ile müzik, analitik düşünce ile yaratıcı vizyon arasında yaşıyorum. Bilgiye olan açlığım dinmedi. Beni harekete geçiren, fikirleri gerçeğe dönüştürme isteği.',
    'Üretmek için yaratıldım.'
  ];

  const languageRaw = String(language || 'en').toLowerCase();
  const normalizedLanguage = languageRaw.startsWith('de')
    ? 'de'
    : languageRaw.startsWith('tr')
      ? 'tr'
      : 'en';

  const content = {
    de: {
      label: 'Über mich',
      paragraphs: personalParagraphsDe
    },
    tr: {
      label: 'Hakkımda',
      paragraphs: personalParagraphsTr
    },
    en: {
      label: 'About',
      paragraphs: personalParagraphsEn
    }
  };

  const copy = content[normalizedLanguage] || content.en;

  useEffect(() => {
    if (!sectionRef.current || !titleRef.current || !textRef.current) return;

    const titleSplit = new SplitType(titleRef.current, { types: 'words, chars' });
    const paragraphEls = Array.from(textRef.current.querySelectorAll('p'));
    const textSplits = paragraphEls.map((paragraphEl) => new SplitType(paragraphEl, { types: 'words, chars' }));

    // Paragraphs outside the viewport are skipped by the browser. Lock in their
    // real height so the page length (and every scroll trigger) stays correct.
    const measureParagraphs = () => {
      paragraphEls.forEach((el) => { el.style.contentVisibility = 'visible'; });
      const heights = paragraphEls.map((el) => el.offsetHeight);
      paragraphEls.forEach((el, i) => {
        el.style.containIntrinsicSize = `auto ${heights[i]}px`;
        el.style.contentVisibility = 'auto';
      });
    };
    measureParagraphs();
    ScrollTrigger.addEventListener('refreshInit', measureParagraphs);

    const ctx = gsap.context(() => {
    const words = [...titleRef.current.querySelectorAll('.word')];

    words.forEach((word) => {
      const chars = word.querySelectorAll('.char');
      const charsTotal = chars.length;

      chars.forEach((char) => {
        gsap.set(char.parentNode, { perspective: 1000 });
      });

      gsap.fromTo(
        chars,
        {
          x: (position) => {
            const half = Math.ceil(charsTotal / 2);
            const factor = position < half
              ? position
              : half - Math.abs(Math.floor(charsTotal / 2) - position) - 1;
            const base = charsTotal % 2
              ? Math.abs(half - 1 - factor)
              : Math.abs(half - factor);
            return base * 200 * (position < charsTotal / 2 ? -1 : 1);
          },
          y: (position) => {
            const half = Math.ceil(charsTotal / 2);
            const factor = position < half
              ? position
              : half - Math.abs(Math.floor(charsTotal / 2) - position) - 1;
            return factor * 60;
          },
          rotationY: -270,
          rotationZ: (position) => {
            const half = Math.ceil(charsTotal / 2);
            const factor = position < half
              ? position
              : half - Math.abs(Math.floor(charsTotal / 2) - position) - 1;
            const base = Math.abs(factor - charsTotal / 2) * 8;
            return position < charsTotal / 2 ? base : -base;
          }
        },
        {
          ease: 'power2.inOut',
          x: 0,
          y: 0,
          rotationZ: 0,
          rotationY: 0,
          scale: 1,
          scrollTrigger: {
            trigger: word,
            start: 'top bottom+=40%',
            end: 'top top+=15%',
            scrub: true
          }
        }
      );
    });

    /* The letters of the text rise one after the other. There are thousands of them, so they are set
       directly and only where something changes: a tween per letter stalls the page on a long jump. */
    const textChars = [...textRef.current.querySelectorAll('.char')];
    const STEP = 0.05;                                 // delay from letter to letter
    const RISE = 0.5;                                  // time that one letter takes
    const total = STEP * (textChars.length - 1) + RISE;
    const set = (el, k) => {
      el.style.opacity = k < 1 ? k : '';
      el.style.transform = k < 1 ? `scale(${1.8 - 0.8 * k}, ${0.1 + 0.9 * k})` : '';
    };
    textChars.forEach((el) => { el.style.transformOrigin = '50% 100%'; set(el, 0); });
    let shown = 0;
    const show = ({ progress }) => {
      const time = progress * total;
      const from = Math.max(0, Math.floor((Math.min(shown, time) - RISE) / STEP));
      const to = Math.min(textChars.length - 1, Math.ceil(Math.max(shown, time) / STEP));
      for (let i = from; i <= to; i += 1) set(textChars[i], Math.min(1, Math.max(0, (time - i * STEP) / RISE)));
      shown = time;
    };
    ScrollTrigger.create({
      trigger: textRef.current,
      start: 'top bottom+=28%',
      end: 'bottom center+=30%',
      onUpdate: show,
      onRefresh: show,
    });
    });

    return () => {
      ScrollTrigger.removeEventListener('refreshInit', measureParagraphs);
      ctx.revert();
      titleSplit.revert();
      textSplits.forEach((split) => split.revert());
    };
  }, [normalizedLanguage]);

  return (
    <section
      key={`about-transition-${normalizedLanguage}`}
      ref={sectionRef}
      className={styles.transition}
      id="about"
      aria-label={copy.label}
    >
      <div className={styles.inner}>
        <h2 ref={titleRef} className={styles.title}>
          <span className={`${styles.fontUpper} ${styles.font23}`}>Beyond</span>
          <span className={`${styles.fontUpper} ${styles.font16}`}>the</span>
          <span className={`${styles.fontUpper} ${styles.font23}`}>Blueprint</span>
        </h2>
        <div className={styles.aboutRow}>
          <span className={styles.aboutLabel}>{copy.label}</span>
          <div key={`about-text-${normalizedLanguage}`} ref={textRef} className={styles.text}>
            {copy.paragraphs.map((paragraph, index) => (
              <p key={index} className={index === copy.paragraphs.length - 1 ? `${styles.paragraph} ${styles.closing}` : styles.paragraph}>
                {paragraph}
              </p>
            ))}
            <img
              src="/Unterschrift.png"
              alt="Unterschrift Can Yildiz"
              className={styles.signature}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutTransition;
