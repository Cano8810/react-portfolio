import { lazy, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { IconCheck, IconMail, IconPhone } from '@tabler/icons-react';
import { content } from '../../data/content';
import { useLanguage } from '../../context/LanguageContext';
import useInView from '../../hooks/useInView';
import useOnScreen from '../../hooks/useOnScreen';
import useSoon from '../../hooks/useSoon';
import { HoverBorderGradient } from '../ui/HoverBorderGradient';
import BlurText from '../ui/BlurText';
import Safe from '../ui/Safe';
import styles from './Contact.module.css';

const Lanyard = lazy(() => import('../ui/Lanyard'));
const BADGE = { de: ['ROBOTIK', '& KI'], en: ['ROBOTICS', '& AI'], tr: ['ROBOTIK', '& YZ'] };
const INQUIRIES = ['inquiryJob', 'inquiryProject', 'inquiryOther'];
const EMPTY = { name: '', email: '', inquiry: 'inquiryJob', message: '' };

const Badge = () => {
  const { language } = useLanguage();
  const slot = useRef(null);
  const [ref, close] = useOnScreen('300px');
  const near = useSoon(5100, true) || close;
  const inView = useInView(ref, '0px');
  const [wide] = useState(() => window.matchMedia('(min-width: 861px)').matches);
  return (
    <div ref={ref} className={styles.badge} aria-hidden="true">
      <span ref={slot} className={styles.slot} />
      {near && wide && (
        <Safe fallback={null}>
          <Lanyard slot={slot} active={inView} back={BADGE[language]} />
        </Safe>
      )}
    </div>
  );
};

const Contact = () => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState(EMPTY);
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'loading', message: t('sending') });

    try {
      await emailjs.send(
        'service_7v8bgbj',
        'template_3i4h1f5',
        {
          from_name: formData.name,
          from_email: formData.email,
          message: `[${t(formData.inquiry)}]\n\n${formData.message}`,
        },
        'UCfwjamPYvnWqCcX3'
      );

      setStatus({
        type: 'success',
        message: t('messageSent'),
      });
      setFormData(EMPTY);
    } catch (error) {
      console.error('EmailJS Error:', error);
      setStatus({
        type: 'error',
        message: t('messageError'),
      });
    }
  };

  return (
    <section id="contact" className={styles.contact}>
      <div className={`container ${styles.content}`}>
        <div className={styles.head}>
          <h2 className="visually-hidden">{t('contactTitle')}</h2>
          <div aria-hidden="true">
            <BlurText
              text={t('contactTitle')}
              className={`section-title ${styles.title}`}
              delay={0.05}
              animateBy="words"
              direction="top"
              scrollStart="top 92%"
              scrollEnd="top 65%"
            />
          </div>
          <p className="section-lead">{t('contactSubtitle')}</p>
        </div>

        <div className={styles.card}>
          <Badge />
          <ul className={styles.direct}>
            <li><a href={`mailto:${content.contact.email}`}><IconMail size={20} aria-hidden="true" /> {content.contact.email}</a></li>
            <li><a href={`tel:${content.contact.phone.replace(/\s/g, '')}`}><IconPhone size={20} aria-hidden="true" /> {content.contact.phone}</a></li>
          </ul>
        </div>

        <HoverBorderGradient containerClassName={styles.formShell}>
          <form onSubmit={handleSubmit} className={styles.form}>
            <fieldset className={styles.inquiry}>
              <legend>{t('inquiryLabel')}</legend>
              <div>
                {INQUIRIES.map((option) => (
                  <label key={option}>
                    <input type="radio" name="inquiry" value={option} checked={formData.inquiry === option} onChange={handleChange} />
                    <span>{formData.inquiry === option && <IconCheck size={16} aria-hidden="true" />} {t(option)}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={styles.field}>
              <label htmlFor="name">{t('nameLabel')}</label>
              <input type="text" id="name" name="name" autoComplete="name" value={formData.name} onChange={handleChange} required placeholder={t('namePlaceholder')} />
            </div>
            <div className={styles.field}>
              <label htmlFor="email">{t('emailLabel')}</label>
              <input type="email" id="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required placeholder={t('emailPlaceholder')} />
            </div>
            <div className={styles.field}>
              <label htmlFor="message">{t('messageLabel')}</label>
              <textarea id="message" name="message" value={formData.message} onChange={handleChange} required rows="6" placeholder={t('messagePlaceholder')} data-lenis-prevent />
            </div>

            <p className={styles.status} data-type={status.type} role="status">{status.message}</p>
            <button type="submit" className="btn btn-primary" disabled={status.type === 'loading'}>
              {status.type === 'loading' ? t('sending') : t('sendMessage')}
            </button>
          </form>
        </HoverBorderGradient>
      </div>
    </section>
  );
};

export default Contact;
