import { useState, useEffect, useRef } from 'react';
import './WelcomeLoader.css';

const greetings = [
  'Hallo',
  'Hello',
  'Bonjour',
  'Hola',
  '\u4F60\u597D',
  '\u0645\u0631\u062D\u0628\u0627',
  '\u041F\u0440\u0438\u0432\u0435\u0442',
  'Ol\u00E1',
  '\u0928\u092E\u0938\u094D\u0924\u0947',
  '\u3053\u3093\u306B\u3061\u306F',
  'Merhaba',
  '\uC548\uB155\uD558\uC138\uC694',
  'Hallo'
];

function calculateDurations() {
  const totalDuration = 1800;
  const totalWords = greetings.length - 1;
  const firstRel = 0.36;
  const secondRel = 0.5;
  const lastRel = 0.1;

  const relTimes = [firstRel, secondRel];
  for (let i = 2; i < totalWords; i += 1) {
    const ratio = (i - 2) / (totalWords - 3);
    relTimes.push(secondRel * Math.pow(lastRel / secondRel, ratio));
  }

  const sumRel = relTimes.reduce((a, b) => a + b, 0);
  const durations = relTimes.map((t) => (t / sumRel) * totalDuration);
  durations[0] = Math.min(durations[0], 150);
  durations.push(200);
  return durations;
}

const durations = calculateDurations();

function WelcomeLoader({ onComplete, onFinished }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isSwiping, setIsSwiping] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const callbacks = useRef();
  callbacks.current = { onComplete, onFinished };

  useEffect(() => {
    let timeoutId;
    let currentIdx = 0;

    const showNext = () => {
      if (currentIdx < greetings.length - 1) {
        setIsVisible(false);

        timeoutId = setTimeout(() => {
          currentIdx += 1;
          setCurrentIndex(currentIdx);
          setIsVisible(true);
          timeoutId = setTimeout(showNext, durations[currentIdx]);
        }, 24);
      } else {
        setIsSwiping(true);
        callbacks.current.onComplete?.();
        timeoutId = setTimeout(() => {
          setIsComplete(true);
          callbacks.current.onFinished?.();
        }, 1150);
      }
    };

    timeoutId = setTimeout(showNext, durations[0]);
    return () => clearTimeout(timeoutId);
  }, []);

  if (isComplete) return null;

  return (
    <div className={`welcome-loader ${isSwiping ? 'swiping' : ''}`}>
      <div className={`welcome-word ${isVisible ? 'visible' : 'hidden'}`}>
        {'\u2022'} {greetings[currentIndex]}
      </div>
    </div>
  );
}

export default WelcomeLoader;
