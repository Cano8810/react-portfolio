import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { drillHead, robot } from '../../data/machines';
import Stage3D from '../three/Stage3D';
import ExplodeModel from '../three/ExplodeModel';
import { LabFrame, Segmented, Slider } from './ui';
import s from './labs.module.css';

const TXT = {
  de: { drill: 'Mehrspindelbohrkopf', robot: 'TurtleBot', open: 'Auseinanderziehen', cut: 'Gehäuse', shut: 'geschlossen', section: 'Schnitt', run: 'Antrieb starten', stop: 'Antrieb anhalten', parts: 'Hervorheben', all: 'Alles' },
  en: { drill: 'Four-spindle drill head', robot: 'TurtleBot', open: 'Pull apart', cut: 'Housing', shut: 'closed', section: 'section', run: 'Start drive', stop: 'Stop drive', parts: 'Highlight', all: 'All' },
};

function ExplodeLab({ machine, name, section = false, speed }) {
  const { language, l } = useLanguage();
  const { theme } = useTheme();
  const t = TXT[language] || TXT.en;
  const [explode, setExplode] = useState(0);
  const [cut, setCut] = useState(section);
  const [spin, setSpin] = useState(true);
  const [focus, setFocus] = useState(null);
  const drive = useRef({ cut: section ? 1 : 0, explode: 0, spin: speed });
  const api = useRef(null);

  useEffect(() => {
    drive.current = { cut: section && (cut || explode > 0) ? 1 : 0, explode: explode / 100, spin: spin ? speed : 0 };
    api.current?.();
  }, [cut, explode, spin, section, speed]);

  return (
    <LabFrame title={t[name]}>
      <div className={s.stage}>
        <Stage3D camera={{ position: section ? [2.6, 2.7, 7.8] : [4.6, 4.4, 6.6], fov: 34 }} label={t[name]}>
          <ExplodeModel url={machine.url} drive={drive} focus={focus && [focus]} dark={theme === 'dark'} fit={machine.fit} centre={machine.centre} aspect={machine.aspect} apiRef={api} />
        </Stage3D>
      </div>
      <div className={s.controls}>
        <Slider label={t.open} value={explode} display={`${explode} %`} min={0} max={100} onChange={setExplode} />
        {section && <Segmented label={t.cut} value={cut} onChange={(v) => { setCut(v); if (!v) setExplode(0); }} options={[[false, t.shut], [true, t.section]]} />}
        <Segmented label={t.parts} value={focus} onChange={setFocus} options={[[null, t.all], ...machine.groups.map(([id, text]) => [id, l(text)])]} />
        <button type="button" className={s.button} onClick={() => setSpin(!spin)}>{spin ? t.stop : t.run}</button>
      </div>
    </LabFrame>
  );
}

export const DrillLab = () => <ExplodeLab machine={drillHead} name="drill" section speed={1.1} />;
export const RobotLab = () => <ExplodeLab machine={robot} name="robot" speed={1.6} />;
