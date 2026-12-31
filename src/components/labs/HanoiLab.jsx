import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LabFrame, Readout, fmt } from './ui';
import LineChart from './LineChart';
import { START, createAgent, solved } from './qhanoi';
import s from './labs.module.css';

const EPISODES = 5000;
const BLOCK = 50;
const PEG_X = [95, 280, 465];
const DISC_W = [62, 104, 146];

const TXT = {
  de: { title: 'Q-Learning mit drei Scheiben', src: 'Rechnet live, α = 0,1 und γ = 0,6', train: '5.000 Durchläufe trainieren', again: 'Neu lernen', play: 'Gelernte Lösung abspielen', eps: 'Durchläufe', path: 'Züge der gelernten Strategie', first: 'kürzester Weg gefunden nach', chart: 'Züge bis zum Ziel, Mittel über je 50 Durchläufe', x: 'Durchlauf', y: 'Züge', none: 'noch keine', opt: 'Minimum 7', board: 'Drei Stäbe mit drei Scheiben' },
  en: { title: 'Q-learning with three discs', src: 'Computed live, α = 0.1 and γ = 0.6', train: 'Train 5,000 episodes', again: 'Learn again', play: 'Play learned solution', eps: 'episodes', path: 'moves in the learned strategy', first: 'shortest path found after', chart: 'Moves to the goal, mean of 50 episodes each', x: 'Episode', y: 'Moves', none: 'none yet', opt: 'Minimum 7', board: 'Three pegs with three discs' },
};

export default function HanoiLab() {
  const { language } = useLanguage();
  const t = TXT[language] || TXT.en;
  const agentRef = useRef(null);
  const timer = useRef(0);
  const [board, setBoard] = useState(START);
  const [phase, setPhase] = useState('idle'); // idle | training | ready | playing
  const [progress, setProgress] = useState({ episode: 0, history: [], moves: null, first: null });

  useEffect(() => () => clearTimeout(timer.current), []);

  const play = () => {
    const path = agentRef.current.plan();
    setPhase('playing');
    setBoard(START);
    let i = 0;
    const step = () => {
      setBoard(path[i]);
      i += 1;
      if (i < path.length) timer.current = setTimeout(step, 520);
      else timer.current = setTimeout(() => setPhase('ready'), 300);
    };
    timer.current = setTimeout(step, 350);
  };

  const train = () => {
    clearTimeout(timer.current);
    const agent = createAgent({ episodes: EPISODES });
    agentRef.current = agent;
    const history = [];
    let first = null;
    setBoard(START);
    setPhase('training');
    const tick = () => {
      for (let b = 0; b < 2; b += 1) {
        let sum = 0;
        for (let i = 0; i < BLOCK; i += 1) {
          sum += agent.runEpisode();
          if (first === null && agent.episode % 10 === 0) {
            const path = agent.plan();
            if (path.length === 8 && solved(path[7])) first = agent.episode;
          }
        }
        history.push(sum / BLOCK);
      }
      const path = agent.plan();
      setProgress({ episode: agent.episode, history: [...history], moves: solved(path[path.length - 1]) ? path.length - 1 : null, first });
      if (agent.episode < EPISODES) timer.current = setTimeout(tick, 30);
      else play();
    };
    tick();
  };

  const series = useMemo(
    () => [{ name: t.y, color: 'var(--chart-1)', x: progress.history.map((_, i) => (i + 1) * BLOCK), y: progress.history }],
    [progress.history, t.y]
  );

  return (
    <LabFrame title={t.title} source={t.src}>
      <div className={s.body}>
        <div className={s.twoCol}>
          <svg className={s.hanoi} viewBox="0 0 560 210" role="img" aria-label={t.board}>
            <rect x="10" y="182" width="540" height="8" rx="4" fill="var(--line-strong)" />
            {PEG_X.map((x) => <rect key={x} x={x - 4} y="50" width="8" height="134" rx="4" fill="var(--line-strong)" />)}
            {board.map((peg, disc) => {
              const below = board.filter((p, d) => p === peg && d > disc).length;
              return (
                <rect
                  key={disc}
                  className={s.disc}
                  width={DISC_W[disc]}
                  height="32"
                  rx="10"
                  fill="var(--accent)"
                  opacity={1 - disc * 0.22}
                  style={{ transform: `translate(${PEG_X[peg] - DISC_W[disc] / 2}px, ${148 - below * 36}px)` }}
                />
              );
            })}
          </svg>
          {progress.history.length > 0 ? (
            <LineChart title={t.chart} series={series} xDomain={[0, EPISODES]} yDomain={[0, 90]} xLabel={t.x} xDigits={0} digits={1} height={210} language={language} refLine={{ y: 7, label: t.opt }} />
          ) : (
            <p className={s.hint}>{t.chart}</p>
          )}
        </div>
        <div className={s.readouts} aria-live="polite">
          <Readout label={t.eps}>{fmt(progress.episode, language)}</Readout>
          <Readout label={t.path}>{progress.moves ?? t.none}</Readout>
          <Readout label={t.first}>{progress.first ? fmt(progress.first, language) : t.none}</Readout>
        </div>
      </div>
      <div className={s.controls}>
        <button type="button" className={`${s.button} ${s.primary}`} onClick={train} disabled={phase === 'training' || phase === 'playing'}>
          {progress.episode ? t.again : t.train}
        </button>
        <button type="button" className={s.button} onClick={play} disabled={phase !== 'ready'}>{t.play}</button>
      </div>
    </LabFrame>
  );
}
