import { useEffect, useRef, useState } from 'react';
import { IconArrowLeft, IconArrowRight, IconX } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { cases, findCase, groups } from '../../data/cases';
import content from '../../data/caseContent';
import { toolName } from '../../data/profile';
import { casePath, navigate } from '../../hooks/useHashRoute';
import CaseImage from '../ui/CaseImage';
import Lab from '../labs';
import CaseCover from './CaseCover';
import ArrowText from '../ui/ArrowText';
import CaseLink from './CaseLink';
import s from './CasePage.module.css';

const TXT = {
  de: { back: 'Alle Fallstudien', course: 'Kontext', team: 'Team', when: 'Zeitraum', result: 'Ergebnis', learned: 'Erlernte Kenntnisse', next: 'Nächste Fallstudie', zoom: 'Bild vergrößern', close: 'Bild schließen', see: 'Zur Fallstudie', missing: 'Diese Fallstudie gibt es nicht.', tools: 'Werkzeuge und Methoden' },
  en: { back: 'All case studies', course: 'Context', team: 'Team', when: 'Period', result: 'Result', learned: 'Skills gained', next: 'Next case study', zoom: 'Enlarge image', close: 'Close image', see: 'Go to case study', missing: 'This case study does not exist.', tools: 'Tools and methods' },
  tr: { back: 'Tüm vaka çalışmaları', course: 'Bağlam', team: 'Ekip', when: 'Dönem', result: 'Sonuç', learned: 'Edinilen beceriler', next: 'Sonraki vaka çalışması', zoom: 'Görseli büyüt', close: 'Görseli kapat', see: 'Vaka çalışmasına git', missing: 'Bu vaka çalışması bulunamadı.', tools: 'Araçlar ve yöntemler' },
};

function Photo({ name, alt, onOpen, zoomLabel }) {
  return (
    <button type="button" className={s.photo} onClick={() => onOpen({ name, alt })} aria-label={`${zoomLabel}: ${alt}`}>
      <CaseImage name={name} alt={alt} />
    </button>
  );
}

function Block({ block, t, onOpen }) {
  const { l } = useLanguage();
  if (block.p) return <p className={s.text}>{l(block.p)}</p>;
  if (block.ul) return <ul className={s.list}>{block.ul.map((item, i) => <li key={i}>{l(item)}</li>)}</ul>;
  if (block.lab) return <Lab id={block.lab} />;
  if (block.note) return <p className={s.note}>{l(block.note)}</p>;
  if (block.link) {
    const target = findCase(block.link);
    return (
      <CaseLink slug={block.link} className={s.inlineLink}>
        <ArrowText text={l(target.title)} size={18} />
      </CaseLink>
    );
  }
  if (block.fig) {
    return (
      <figure className={s.figure}>
        <Photo name={block.fig} alt={l(block.alt)} onOpen={onOpen} zoomLabel={t.zoom} />
        {block.cap && <figcaption>{l(block.cap)}</figcaption>}
      </figure>
    );
  }
  if (block.gallery) {
    return (
      <div className={s.gallery} data-count={block.gallery.length}>
        {block.gallery.map((item) => <Photo key={item.name} name={item.name} alt={l(item.alt)} onOpen={onOpen} zoomLabel={t.zoom} />)}
      </div>
    );
  }
  if (block.flow) {
    return (
      <ol className={s.flow}>
        {block.flow.map((step, i) => (
          <li key={i}>
            <strong>{l(step.t)}</strong>
            <span>{l(step.d)}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (block.facts) {
    return (
      <dl className={s.facts}>
        {block.facts.map((fact, i) => (
          <div key={i}>
            <dt>{l(fact.k)}</dt>
            <dd>{l(fact.v)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return null;
}

function Lightbox({ image, onClose, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (image) ref.current?.showModal();
  }, [image]);
  if (!image) return null;
  return (
    <dialog ref={ref} className={s.lightbox} onClose={onClose} onClick={() => ref.current.close()} data-lenis-prevent>
      <CaseImage name={image.name} alt={image.alt} eager />
      <p>{image.alt}</p>
      <button type="button" className={s.close} aria-label={label}><IconX size={22} aria-hidden="true" /></button>
    </dialog>
  );
}

export default function CasePage({ slug, onBack }) {
  const { language, l } = useLanguage();
  const t = TXT[language];
  const item = findCase(slug);
  const data = content[slug];
  const [image, setImage] = useState(null);
  const title = item ? l(item.title) : t.missing;

  useEffect(() => {
    const before = document.title;
    document.title = `${title} | Can Yildiz`;
    return () => { document.title = before; };
  }, [title]);

  const back = (
    <button type="button" className={s.back} onClick={onBack}>
      <IconArrowLeft size={18} aria-hidden="true" /> {t.back}
    </button>
  );

  if (!item || !data) {
    return <div className={`container ${s.page}`}>{back}<h1 className={s.title}>{t.missing}</h1></div>;
  }

  const next = cases[(cases.indexOf(item) + 1) % cases.length];
  const meta = [
    [t.course, l(data.course)],
    [t.team, l(data.team)],
    [t.when, l(item.when)],
    [t.result, l(data.result)],
  ].filter(([, value]) => value);

  return (
    <article className={`container ${s.page}`}>
      {back}
      <header className={s.header}>
        <div>
          <p className={s.group}>{l(groups.find((g) => g.id === item.group).name)}</p>
          <h1 className={s.title}>{title}</h1>
          <p className={s.intro}>{l(data.intro)}</p>
        </div>
        <div data-case-cover className={s.cover}><CaseCover item={item} eager className={s.coverImage} /></div>
      </header>

      <dl className={s.meta}>
        {meta.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
      </dl>

      {language === 'tr' && <p className={s.note}>Ayrıntılı metinler şu anda Almanca ve İngilizce olarak mevcuttur.</p>}

      {data.sections.map((section, i) => (
        <section key={i} className={s.section}>
          <h2>{l(section.h)}</h2>
          <div className={s.blocks}>
            {section.blocks.map((block, k) => <Block key={k} block={block} t={t} onOpen={setImage} />)}
          </div>
        </section>
      ))}

      <section className={s.section}>
        <h2>{t.learned}</h2>
        <div className={s.blocks}>
          <ul className={s.learned}>{data.learned.map((entry, i) => <li key={i}>{l(entry)}</li>)}</ul>
          <ul className={s.tools} aria-label={t.tools}>{item.tools.map((tool) => <li key={tool}>{toolName(tool, language)}</li>)}</ul>
        </div>
      </section>

      <a
        className={s.next}
        href={casePath(next.slug)}
        onClick={(event) => { event.preventDefault(); navigate(casePath(next.slug), event.currentTarget.querySelector('[data-cover]')); }}
      >
        <span className={s.nextLabel}>{t.next}</span>
        <span className={s.nextTitle}>{l(next.title)} <IconArrowRight aria-hidden="true" /></span>
        <span data-cover className={s.nextCover}><CaseCover item={next} small className={s.nextImage} /></span>
      </a>
      <Lightbox image={image} onClose={() => setImage(null)} label={t.close} />
    </article>
  );
}
