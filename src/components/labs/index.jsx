import { Component, Suspense, lazy } from 'react';
import useOnScreen from '../../hooks/useOnScreen';
import useSoon from '../../hooks/useSoon';
import s from './labs.module.css';

/* Every module is its own chunk and mounts shortly before it scrolls into view. */
const registry = {
  drive: lazy(() => import('./DriveLab')),
  gears: lazy(() => import('./GearLab')),
  lidar: lazy(() => import('./LidarLab')),
  drill: lazy(() => import('./ExplodeLab').then((m) => ({ default: m.DrillLab }))),
  robot: lazy(() => import('./ExplodeLab').then((m) => ({ default: m.RobotLab }))),
  part: lazy(() => import('./PartLab')),
  rack: lazy(() => import('./RackLab')),
  graph: lazy(() => import('./GraphLab')),
  hanoi: lazy(() => import('./HanoiLab')),
  pid: lazy(() => import('./PidLab')),
  spring: lazy(() => import('./SpringLab')),
  calib: lazy(() => import('./CalibLab')),
  aki: lazy(() => import('./AkiLab')),
  harmonics: lazy(() => import('./HarmonicsLab')),
  sepsis: lazy(() => import('./SepsisLab')),
  auc: lazy(() => import('./BarLabs').then((m) => ({ default: m.AucLab }))),
  fps: lazy(() => import('./BarLabs').then((m) => ({ default: m.FpsLab }))),
};

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={s.lab} role="alert">
        <p className={s.body}>
          {document.documentElement.lang === 'de'
            ? 'Dieses Modul konnte nicht gestartet werden. Vermutlich ist 3D-Darstellung im Browser deaktiviert.'
            : 'This module could not be started. 3D rendering is probably disabled in this browser.'}
        </p>
      </div>
    );
  }
}

export default function Lab({ id, early = 0 }) {
  const [ref, close] = useOnScreen('500px');
  const near = useSoon(early, true) || close;
  const Module = registry[id];
  if (!Module) return null;
  const skeleton = <div className={`${s.lab} ${s.skeleton}`} aria-hidden="true" />;
  return (
    <div ref={ref}>
      {near ? (
        <Boundary key={id}>
          <Suspense fallback={skeleton}><Module /></Suspense>
        </Boundary>
      ) : skeleton}
    </div>
  );
}
