import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { cases, findCase } from '../../data/cases';
import { subjects } from '../../data/modules';
import T from '../../data/T.js';
import CaseCover from '../case/CaseCover';
import CaseLink from '../case/CaseLink';
import s from './CaseExplorer.module.css';

const TXT = {
  de: { all: 'Alle', filter: 'Nach Fachgebiet filtern', running: 'läuft', more: 'Weitere Module', count: (n) => (n === 1 ? '1 Projekt' : `${n} Projekte`) },
  en: { all: 'All', filter: 'Filter by field', running: 'ongoing', more: 'Further courses', count: (n) => (n === 1 ? '1 project' : `${n} projects`) },
  tr: { all: 'Tümü', filter: 'Alana göre filtrele', running: 'sürüyor', more: 'Diğer dersler', count: (n) => `${n} proje` },
};

/* Every course and every case study exactly once: courses by field, then the projects outside university. */
const inCourse = new Set(subjects.flatMap((subject) => subject.modules.map((module) => module.slug)));
const areas = [
  ...subjects.map(({ id, name, modules }) => ({
    id,
    name,
    rows: modules.filter((module) => module.slug).map((module) => ({ item: findCase(module.slug), context: module.name })),
    more: modules.filter((module) => !module.slug),
  })),
  {
    id: 'eigen',
    name: T('Eigene Projekte', 'Own projects', 'Kendi projelerim'),
    rows: cases.filter((item) => !inCourse.has(item.slug)).map((item) => ({ item, context: item.when })),
    more: [],
  },
];

export default function CaseExplorer() {
  const { language, l } = useLanguage();
  const t = TXT[language];
  const [area, setArea] = useState(null);
  const [preview, setPreview] = useState('autonome-navigation');
  const shownAreas = area ? areas.filter(({ id }) => id === area) : areas;
  const visible = shownAreas.flatMap(({ rows }) => rows);
  const shown = (visible.find(({ item }) => item.slug === preview) || visible[0]).item;

  return (
    <div id="fallstudien" className={s.explorer}>
      <div className={s.filters} role="group" aria-label={t.filter}>
        <button type="button" aria-pressed={area === null} onClick={() => setArea(null)}>{t.all}</button>
        {areas.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={area === id} onClick={() => setArea(id)}>{l(name)}</button>
        ))}
      </div>

      <div className={s.index}>
        <div>
          {shownAreas.map(({ id, name, rows, more }) => (
            <section key={id} className={s.area} aria-labelledby={`area-${id}`}>
              <header className={s.areaHead}>
                <h3 id={`area-${id}`}>{l(name)}</h3>
                <span>{t.count(rows.length)}</span>
              </header>
              <ul>
                {rows.map(({ item, context }) => (
                  <li key={item.slug}>
                    <CaseLink
                      slug={item.slug}
                      className={s.row}
                      data-active={item.slug === shown.slug}
                      onPointerEnter={() => setPreview(item.slug)}
                      onFocus={() => setPreview(item.slug)}
                    >
                      <span className={s.thumb} aria-hidden="true"><CaseCover item={item} small /></span>
                      <span className={s.rowText}>
                        <span className={s.rowTitle}>{l(item.title)}</span>
                        <span className={s.rowMeta}>{l(context)}{item.running ? `, ${t.running}` : ''}</span>
                      </span>
                    </CaseLink>
                  </li>
                ))}
              </ul>
              {more.length > 0 && (area ? (
                <dl className={s.courses}>
                  {more.map((module, i) => (
                    <div key={i}><dt>{l(module.name)}</dt><dd>{l(module.text)}</dd></div>
                  ))}
                </dl>
              ) : (
                <p className={s.more}><b>{t.more}:</b> {more.map((module) => l(module.name)).join(', ')}</p>
              ))}
            </section>
          ))}
        </div>

        <div className={s.preview} aria-hidden="true">
          <AnimatePresence initial={false}>
            <motion.div
              key={shown.slug}
              className={s.previewCard}
              initial={{ opacity: 0, clipPath: 'inset(12% 0% 0% 0% round 16px)' }}
              animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <CaseCover item={shown} small className={s.previewImage} />
              <p>{l(shown.teaser)}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
