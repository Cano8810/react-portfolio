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
    'Ich wuchs als Sohn eines zielstrebigen Ingenieurs auf, der seine Arbeit liebte. Mein Vater arbeitete als Maschinenbauingenieur in der Sicherheitstechnik der Automobilbranche. Er erzählte mit Stolz, dass seine Arbeit Leben rettet: durch Crashtests, durch innovative Fahrzeugsysteme, durch präzise Entwicklung. Als Kind war ich fasziniert von seinen Reisen, den Projekten, den Fahrzeugen, an denen er arbeitete. Technik war für mich nie abstrakt. Sie hatte Bedeutung.',
    'Gleichzeitig prägten mich Geschichten von Visionären: Iron Man, Interstellar, Zurück in die Zukunft, Star Wars, Der Marsianer. Filme, in denen Wissenschaft nicht nur Theorie war, sondern Zukunft formte. Mein Vater förderte meinen Drang zu bauen und auszuprobieren. Ich reparierte Spielzeuge, statt sie wegzuwerfen. Ich zeichnete keine klassischen Kinderbilder, sondern kindliche Konstruktionsskizzen von Magnetschwebebahnen und futuristischen Systemen.',
    'Mit neun reparierte ich Controller und Konsolen. Mit elf bekam ich mein erstes Pocketbike. Mit zwölf zerlegte ich gemeinsam mit meinem Vater ein Chopper-Bike bis aufs Gerüst, reinigte, modifizierte und lackierte es schwarz. Aus einzelnen Teilen wurde etwas Eigenes. Technik wurde nicht nur verstanden, sie wurde erlebt.',
    'Während mein Vater meine Begeisterung für Maschinen prägte, brachte meine Mutter eine andere Dimension hinein. Sie inspirierte mich durch Design und Musik. Ich lernte Klavier, entdeckte durch Hans Zimmer die Kraft cineastischer Musik und begann schließlich, eigene Stücke zu komponieren. Analoge Emotion und digitale Produktion verschmolzen. Ich erkannte: Kreativität und Technik sind keine Gegensätze.',
    'In der Schule wurde mir klar, dass meine Stärke nicht in Worten lag, sondern in Zahlen und Naturwissenschaften. Physik wurde zu einer Leidenschaft. Die Eleganz mathematischer Formeln, die Naturgesetze, die Erklärbarkeit des Universums: Sie veränderten meinen Blick auf die Welt.',
    'Einen Schlüsselmoment erlebte ich nach meiner ersten Experimentalphysik-Prüfung. Auf dem Heimweg, an einem nebligen Abend, mit dem Soundtrack von Oppenheimer im Ohr, begann ich, meine Umgebung anders wahrzunehmen. Lichtbögen um Straßenlaternen, Schwingungen von Ästen im Wind, akustische Resonanzen meiner Schritte. Energie kann weder erzeugt noch vernichtet werden, nur umgewandelt. In diesem Moment verstand ich nicht nur die Theorie. Ich spürte sie.',
    'Mit dem Aufkommen der künstlichen Intelligenz wurde mir klar, dass eine neue Revolution begann. Ich wollte nicht nur Zuschauer sein. Ich wollte Teil davon werden. Ich wählte meinen Schwerpunkt: Robotik und angewandte künstliche Intelligenz. Ich lernte zu programmieren, entwickelte Projekte, verband Technik mit Gestaltung und begann, Webdesign und Development als Freelancer umzusetzen. Wissen wurde Praxis.',
    'Heute bin ich 23. Mein Wissensdurst ist nicht gestillt. Ich lebe zwischen Tasten auf dem Laptop und Tasten auf dem Klavier. Zwischen Codes und Melodien. Zwischen analytischem Denken und kreativer Vision.',
    'Ich weiß nur eines:',
    'Ich wurde geschaffen, um zu erschaffen.'
  ];

  const personalParagraphsEn = [
    'I grew up as the son of an ambitious engineer who loved his work. My father worked as a mechanical engineer in automotive safety technology. He proudly told me that his work saves lives: through crash tests, innovative vehicle systems, and precise development. As a child, I was fascinated by his travels, his projects, and the vehicles he worked on. For me, technology was never abstract. It had meaning.',
    'At the same time, stories of visionaries shaped me: Iron Man, Interstellar, Back to the Future, Star Wars, The Martian. Films where science was not just theory, but something that shaped the future. My father encouraged my urge to build and experiment. I repaired toys instead of throwing them away. I did not draw typical children\'s pictures, but childlike construction sketches of maglev trains and futuristic systems.',
    'At nine, I repaired controllers and consoles. At eleven, I got my first pocket bike. At twelve, my father and I completely stripped a chopper bike to the frame, cleaned it, modified it, and painted it black. Individual parts became something of our own. Technology was not only understood, it was experienced.',
    'While my father shaped my passion for machines, my mother brought in another dimension. She inspired me through design and music. I learned piano, discovered the power of cinematic music through Hans Zimmer, and eventually started composing my own pieces. Analog emotion and digital production merged. I realized: creativity and technology are not opposites.',
    'At school, I realized my strength was not in words, but in numbers and natural sciences. Physics became a passion. The elegance of mathematical formulas, the laws of nature, and the explainability of the universe changed the way I see the world.',
    'I experienced a key moment after my first experimental physics exam. On my way home, on a foggy evening, with the Oppenheimer soundtrack in my ears, I began to perceive my surroundings differently. Halos around streetlights, oscillations of branches in the wind, acoustic resonances of my footsteps. Energy can neither be created nor destroyed, only transformed. In that moment, I did not just understand the theory. I felt it.',
    'With the rise of artificial intelligence, I realized a new revolution had begun. I did not want to be just a spectator. I wanted to be part of it. I chose my focus: robotics and applied artificial intelligence. I learned to code, developed projects, combined engineering with design, and started delivering web design and development as a freelancer. Knowledge became practice.',
    'Today I am 23. My thirst for knowledge is not satisfied. I live between keys on my laptop and keys on the piano. Between code and melodies. Between analytical thinking and creative vision.',
    'I know only one thing:',
    'I was created to create.'
  ];

  const personalParagraphsTr = [
    'İşini seven, hedef odaklı bir mühendisin oğlu olarak büyüdüm. Babam otomotiv sektörünün güvenlik teknolojilerinde makine mühendisi olarak çalışıyordu. Çalışmasının hayat kurtardığını gururla anlatırdı: çarpışma testleriyle, yenilikçi araç sistemleriyle ve hassas geliştirme süreçleriyle. Çocukken onun seyahatleri, projeleri ve üzerinde çalıştığı araçlar beni büyülüyordu. Benim için teknoloji hiçbir zaman soyut olmadı. Bir anlamı vardı.',
    'Aynı zamanda vizyonerlerin hikayeleri beni şekillendirdi: Iron Man, Interstellar, Geleceğe Dönüş, Star Wars, Marslı. Bilimin sadece teori değil, geleceği şekillendiren bir güç olduğu filmler. Babam üretme ve deneme isteğimi her zaman destekledi. Oyuncaklarımı atmak yerine tamir ettim. Klasik çocuk resimleri değil; manyetik trenler ve futuristik sistemler üzerine çocukça mühendislik eskizleri çizdim.',
    'Dokuz yaşımda kontrolcüler ve oyun konsolları tamir ediyordum. On birimde ilk pocket bike\'ımı aldım. On ikimde babamla birlikte bir chopper motosikleti şasesine kadar söktük, temizledik, modifiye ettik ve siyaha boyadık. Parçalardan bize ait bir şey doğdu. Teknoloji sadece anlaşılmadı, yaşandı.',
    'Babam makineler konusundaki tutkumu beslerken, annem bana başka bir boyut kattı. Tasarım ve müzikle ilham verdi. Piyano öğrendim, Hans Zimmer sayesinde sinematik müziğin gücünü keşfettim ve sonunda kendi bestelerimi yapmaya başladım. Analog duygu ile dijital üretim birleşti. Şunu fark ettim: yaratıcılık ve teknoloji birbirinin zıttı değil.',
    'Okulda güçlü yanımın kelimeler değil; sayılar ve fen bilimleri olduğunu fark ettim. Fizik bir tutkuya dönüştü. Matematiksel formüllerin zarafeti, doğa yasaları ve evrenin açıklanabilirliği dünyaya bakışımı değiştirdi.',
    'İlk deneysel fizik sınavımdan sonra bir dönüm noktası yaşadım. Sisli bir akşam eve dönerken, kulaklığımda Oppenheimer film müziği varken çevremi farklı algılamaya başladım. Sokak lambalarının etrafındaki ışık halkaları, rüzgarda sallanan dalların titreşimleri, adımlarımın akustik rezonansı. Enerji ne yaratılabilir ne de yok edilebilir, sadece dönüşür. O anda teoriyi sadece anlamadım. Onu hissettim.',
    'Yapay zekanın yükselişiyle yeni bir devrimin başladığını gördüm. Sadece izleyici olmak istemedim. Bunun bir parçası olmak istedim. Odağımı seçtim: robotik ve uygulamalı yapay zeka. Programlama öğrendim, projeler geliştirdim, tekniği tasarımla birleştirdim ve freelancer olarak web tasarım ile geliştirme çalışmaları yapmaya başladım. Bilgi pratiğe dönüştü.',
    'Bugün 23 yaşındayım. Öğrenme açlığım dinmedi. Laptop tuşlarıyla piyano tuşları arasında yaşıyorum. Kodlar ile melodiler arasında. Analitik düşünce ile yaratıcı vizyon arasında.',
    'Sadece bir şey biliyorum:',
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
              <p key={index} className={styles.paragraph}>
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
