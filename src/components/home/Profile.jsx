import { useState } from 'react';
import { IconDownload } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { content } from '../../data/content';
import { findCase } from '../../data/cases';
import { certificates, languagesSpoken, skills, toolName } from '../../data/profile';
import ArrowText from '../ui/ArrowText';
import CaseLink from '../case/CaseLink';
import Career from './Career';
import s from './Profile.module.css';

const TXT = {
  de: { skills: 'Kenntnisse mit Beleg', skillsLead: 'Wählen Sie ein Gebiet. Darunter stehen die Projekte, in denen ich es angewandt habe.', proof: 'Angewandt in', certs: 'Zertifikate', langs: 'Sprachen', area: 'Gebiet' },
  en: { skills: 'Skills with evidence', skillsLead: 'Pick a field. Below it are the projects in which I applied it.', proof: 'Applied in', certs: 'Certificates', langs: 'Languages', area: 'Field' },
  tr: { skills: 'Kanıtıyla beceriler', skillsLead: 'Bir alan seçin. Altında bunu uyguladığım projeler yer alıyor.', proof: 'Uygulandığı projeler', certs: 'Sertifikalar', langs: 'Diller', area: 'Alan' },
};

export default function Profile() {
  const { language, l, t: tr } = useLanguage();
  const t = TXT[language];
  const [skill, setSkill] = useState(skills[0]);

  return (
    <section id="profile" className={s.section}>
      <div className={`container ${s.inner}`}>
        <Career />

        <div className={s.downloads}>
          <a className="btn btn-primary" href={content.documents.portfolio} download>
            <IconDownload size={19} aria-hidden="true" /> {tr('downloadPortfolio')}
          </a>
          <a className="btn" href={content.documents.cv} download>
            <IconDownload size={19} aria-hidden="true" /> {tr('downloadCv')}
          </a>
        </div>

        <div className={s.skills}>
          <h3>{t.skills}</h3>
          <p className="section-lead">{t.skillsLead}</p>
          <div className={s.areas} role="group" aria-label={t.area}>
            {skills.map((entry) => (
              <button key={entry.id} type="button" aria-pressed={entry === skill} onClick={() => setSkill(entry)}>{l(entry.name)}</button>
            ))}
          </div>
          <div key={skill.id} className={s.skillPanel} aria-live="polite">
            <ul className={s.tools}>{skill.tools.map((tool, i) => <li key={tool} style={{ '--i': i }}>{toolName(tool, language)}</li>)}</ul>
            <div>
              <p className={s.proofLabel}>{t.proof}</p>
              <ul className={s.proof}>
                {skill.proof.map((slug) => (
                  <li key={slug}><CaseLink slug={slug} className={s.link}><ArrowText text={l(findCase(slug).title)} size={17} /></CaseLink></li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className={s.bottom}>
          <div>
            <h3>{t.certs}</h3>
            <ul className={s.certs}>
              {certificates.map((entry, i) => (
                <li key={i}><strong>{l(entry.name)}</strong><span>{entry.by}, {l(entry.info)}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h3>{t.langs}</h3>
            <p>{l(languagesSpoken)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
