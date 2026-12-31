import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { timeline } from '../../data/profile';
import ArrowText from '../ui/ArrowText';
import CaseLink from '../case/CaseLink';
import s from './Career.module.css';

/* Put your own picture here, portrait format, at least 900 x 1200 px. */
const PORTRAIT = '/images/about-portrait.jpg';

const TXT = {
  de: { title: 'Werdegang', place: 'Meine Straße in Hamburg', pending: 'Foto folgt', portrait: 'Porträt von Can Yildiz' },
  en: { title: 'Background', place: 'My street in Hamburg', pending: 'Photo to follow', portrait: 'Portrait of Can Yildiz' },
  tr: { title: 'Özgeçmiş', place: 'Hamburg’daki sokağım', pending: 'Fotoğraf yakında', portrait: 'Can Yildiz portresi' },
};

/* A moving picture instead of a video: starting the video decoder held the whole page for a second.
   Made with: ffmpeg -i about-loop.mp4 -an -vf scale=640:-2 -c:v libsvtav1 -crf 38 -preset 6 -pix_fmt yuv420p -loop 0 about-loop.avif */
function Street({ caption }) {
  const still = useReducedMotion();
  return (
    <figure className={s.street}>
      <picture>
        {!still && <source srcSet="/videos/about-loop.avif" type="image/avif" />}
        <img src="/videos/about-loop.webp" alt={caption} width="640" height="336" loading="lazy" decoding="async" />
      </picture>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/* Name plate, picture and street on the left, the stations as filling lines on the right. */
export default function Career() {
  const { language, l } = useLanguage();
  const t = TXT[language];
  const still = useReducedMotion();
  const [photo, setPhoto] = useState(true);

  return (
    <div className={s.career}>
      <div className={s.media}>
        <h2 className={s.title}>{t.title}</h2>
        <div className={s.portrait}>
          {photo
            ? <img src={PORTRAIT} alt={t.portrait} loading="lazy" onError={() => setPhoto(false)} />
            : <p><strong>Can<br />Yildiz</strong><span>{t.pending}</span></p>}
        </div>
        <Street caption={t.place} />
      </div>

      <div className={s.groups}>
        {timeline.map((group, g) => (
          <section key={g} className={s.group}>
            <h3>{l(group.group)}</h3>
            <ul>
              {group.items.map((item, i) => (
                <li key={i}>
                  <div className={s.row}>
                    {item.slug
                      ? <CaseLink slug={item.slug} className={s.what}><ArrowText text={l(item.what)} size={18} /></CaseLink>
                      : <strong className={s.what}>{l(item.what)}</strong>}
                    <motion.i
                      aria-hidden="true"
                      initial={still ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 'some', margin: '0px 0px -12% 0px' }}
                      transition={{ duration: 1.1, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <span className={s.when}>{l(item.when)}</span>
                  </div>
                  {item.note && <p>{l(item.note)}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
