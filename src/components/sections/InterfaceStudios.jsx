import InterfaceLoadingScreen from '../ui/InterfaceLoadingScreen';
import styles from './InterfaceStudios.module.css';

const InterfaceStudios = () => {
  return (
    <>
      <InterfaceLoadingScreen />
      <section id="interface-studios" className={styles.interfaceStudios}>
        <div className={`${styles.container} container`}>
          <div className={styles.statusWrap}>
            <span className={styles.badge}>Baustelle</span>
            <h2 className={styles.title}>Interface Studios</h2>
            <p className={styles.subtitle}>
              Dieser Bereich wird aktuell überarbeitet und zu einem späteren Zeitpunkt fertiggestellt.
            </p>
          </div>
        </div>
      </section>
    </>
  );
};

export default InterfaceStudios;
