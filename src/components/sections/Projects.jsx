import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import { useLanguage } from '../../context/LanguageContext';
import CardSwap, { Card } from '../ui/CardSwap';
import { TextAnimator } from '../../lib/codrops/effect-1/text-animator';
import ShuffleText from '../ui/ShuffleText';
import InfiniteLayersGrid from '../ui/InfiniteLayersGrid';
import { projects as portfolioProjects } from '../../data/projects';
import TARSProjectCard from '../../../components/TARSProjectCard';
import styles from './Projects.module.css';

const Projects = () => {
  const { t } = useLanguage();

  const workCards = useMemo(() => [
    {
      id: 1,
      label: t('cardWorkLabel'),
      icon: '◆',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&h=400&fit=crop',
      number: '1',
      title: t('cardWorkTitle'),
      description: t('cardWorkDesc'),
      fullDescription: t('cardWorkFullDesc'),
      technologies: ['Full-Stack Development', 'Team Lead', 'Agile/Scrum', 'Code Reviews'],
      link: '#',
      github: '#'
    },
    {
      id: 2,
      label: t('cardInternLabel'),
      icon: '○',
      image: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=600&h=400&fit=crop',
      number: '2',
      title: t('cardInternTitle'),
      description: t('cardInternDesc'),
      fullDescription: t('cardInternFullDesc'),
      technologies: ['Web Development', 'UI/UX', 'Datenbanken', 'API Design'],
      link: '#',
      github: '#'
    },
    {
      id: 3,
      label: t('cardCreativeLabel'),
      icon: '✦',
      image: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=600&h=400&fit=crop',
      number: '3',
      title: t('cardCreativeTitle'),
      description: t('cardCreativeDesc'),
      fullDescription: t('cardCreativeFullDesc'),
      technologies: ['Figma', 'After Effects', 'Blender', 'Creative Coding'],
      link: '#',
      github: '#'
    },
    {
      id: 4,
      label: t('cardProjectsLabel'),
      icon: '≡',
      image: 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=600&h=400&fit=crop',
      number: '4',
      title: t('cardProjectsTitle'),
      description: t('cardProjectsDesc'),
      fullDescription: t('cardProjectsFullDesc'),
      technologies: ['React', 'Node.js', 'TypeScript', 'Open Source'],
      link: '#',
      github: '#'
    }
  ], [t]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedProjectTemplate, setSelectedProjectTemplate] = useState(null);
  const modalRef = useRef(null);

  const currentCard = workCards[activeIndex];

  const handleCardClick = (index) => setSelectedCard(workCards[index]);
  const closeModal = () => {
    setSelectedCard(null);
    setSelectedProjectTemplate(null);
  };

  // Infinite grid items & layout from portfolio projects
  const gridItems = useMemo(
    () =>
      portfolioProjects.map((p) => ({
        src: p.image,
        caption: `${p.title}<br>${(p.technologies || []).slice(0, 2).join(' · ')}`,
      })),
    []
  );

  const gridLayout = useMemo(
    () => [
      { x: 71, y: 58, w: 400, h: 270 },
      { x: 211, y: 255, w: 540, h: 360 },
      { x: 631, y: 158, w: 400, h: 270 },
      { x: 1191, y: 245, w: 260, h: 195 },
      { x: 351, y: 687, w: 260, h: 290 },
      { x: 751, y: 824, w: 205, h: 154 },
      { x: 911, y: 540, w: 260, h: 350 },
      { x: 1051, y: 803, w: 400, h: 300 },
      { x: 71, y: 922, w: 350, h: 260 },
    ],
    []
  );

  const handleGridItemClick = (index) => {
    const project = portfolioProjects[index];
    if (project) setSelectedProjectTemplate(project);
  };

  const buildDetailRows = (card) => {
    if (!card) return [];
    return portfolioProjects.map((project, index) => ({
      id: index + 1,
      col1: project.title,
      col2: (project.technologies && project.technologies[0]) || 'N/A',
      col3: `${String(2150 + index * 7)}-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
      col4: (project.technologies && project.technologies[1]) || 'N/A',
      url: project.live || project.github || '#',
      project
    }));
  };

  useEffect(() => {
    if (!selectedCard || !modalRef.current || selectedProjectTemplate) return;

    const root = modalRef.current;
    const disposers = [];

    // Codrops behavior: animate all columns of one row on row hover
    root.querySelectorAll(`.${styles.codropsListItem}`).forEach((row) => {
      const cols = Array.from(row.querySelectorAll('.codrops-hover-effect'));
      const animators = cols.map((col) => new TextAnimator(col));
      const handleEnter = () => {
        animators.forEach((animator) => animator.animate());
      };
      row.addEventListener('mouseenter', handleEnter);
      disposers.push(() => row.removeEventListener('mouseenter', handleEnter));
    });

    // Keep individual hover effect for non-row items (header labels/links)
    root.querySelectorAll('.codrops-hover-effect').forEach((item) => {
      if (item.closest(`.${styles.codropsListItem}`)) return;
      const animator = new TextAnimator(item);
      const handleEnter = () => animator.animate();
      item.addEventListener('mouseenter', handleEnter);
      disposers.push(() => item.removeEventListener('mouseenter', handleEnter));
    });

    return () => disposers.forEach((dispose) => dispose());
  }, [selectedCard, selectedProjectTemplate]);

  return (
    <section id="work" className={styles.projects}>
      <div className={styles.workContainer}>
        <div className={styles.workContent}>
          <h2 className={styles.workTitle} key={currentCard.title}>
            {currentCard.title}
          </h2>
          <p className={styles.workSubtitle} key={currentCard.description}>
            {currentCard.description}
          </p>
        </div>

        <div className={styles.cardSwapWrapper}>
          <CardSwap
            cardDistance={70}
            verticalDistance={80}
            delay={3500}
            pauseOnHover
            width={550}
            height={400}
            onCardChange={(index) => setActiveIndex(index)}
            onCardClick={handleCardClick}
          >
            {workCards.map((card) => (
              <Card key={card.id}>
                <div className={styles.cardContent}>
                  <div className={styles.cardLabel}>
                    <span className={styles.cardIcon}>{card.icon}</span>
                    <span>{card.label}</span>
                  </div>
                  <div
                    className={styles.cardImage}
                    style={{ backgroundImage: `url(${card.image})` }}
                  >
                    <span className={styles.cardNumber}>{card.number}</span>
                  </div>
                </div>
              </Card>
            ))}
          </CardSwap>
        </div>
      </div>

      <AnimatePresence>
        {selectedCard && (
          <motion.div
            className={styles.modalOverlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
          >
            <motion.div
              ref={modalRef}
              className={styles.modal}
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className={styles.closeButton} onClick={closeModal}>
                <FiX size={20} />
              </button>

              <div className={styles.modalContent}>
                <div className={styles.modalInfo}>
                  <div className={styles.codropsShell}>
                    {!selectedProjectTemplate ? (
                      <section className={styles.codropsContent}>
                      <p className={styles.codropsIntro}>
                        <ShuffleText
                          text="Project Overview"
                          tag="span"
                          playOnMount={true}
                          triggerOnHover={true}
                          triggerOnce={false}
                          shuffleDirection="right"
                          shuffleTimes={1}
                          duration={0.35}
                          className={styles.projectOverviewShuffle}
                        />
                      </p>
                      <h2 className={styles.codropsContentTitle}>
                        <span className="codrops-hover-effect codrops-hover-effect--cursor-square">{selectedCard.title}</span>
                      </h2>

                      <ul className={styles.codropsList}>
                        {buildDetailRows(selectedCard).map((row) => (
                          <li
                            key={row.id}
                            className={`${styles.codropsListItem} ${row.url && row.url !== '#' ? styles.codropsListItemClickable : ''}`}
                            onClick={() => {
                              if (!row.project) return;
                              setSelectedProjectTemplate(row.project);
                            }}
                            role={row.url && row.url !== '#' ? 'button' : undefined}
                            tabIndex={row.url && row.url !== '#' ? 0 : undefined}
                            onKeyDown={(e) => {
                              if (!row.project) return;
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedProjectTemplate(row.project);
                              }
                            }}
                          >
                            <span className={`${styles.codropsListCol} codrops-hover-effect codrops-hover-effect--cursor-square`}>{row.col1}</span>
                            <span className={`${styles.codropsListCol} codrops-hover-effect codrops-hover-effect--cursor-square`}>{row.col2}</span>
                            <span className={`${styles.codropsListCol} codrops-hover-effect codrops-hover-effect--cursor-square`}>{row.col3}</span>
                            <span className={`${styles.codropsListCol} codrops-hover-effect codrops-hover-effect--cursor-square`}>{row.col4}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                    ) : (
                      <div className={styles.gridFullscreen}>
                        <button
                          type="button"
                          className={styles.gridBackButton}
                          onClick={() => setSelectedProjectTemplate(null)}
                        >
                          ← Back
                        </button>
                        <InfiniteLayersGrid
                          items={gridItems}
                          layout={gridLayout}
                          onItemClick={(index) => {
                            const project = portfolioProjects[index];
                            if (project) setSelectedProjectTemplate(project);
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Projects;
