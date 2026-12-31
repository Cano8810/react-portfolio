import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';

/* Moves the camera back on narrow screens, so the whole scene stays inside. `aspect`: width by height it needs. */
export default function FitView({ aspect }) {
  const { camera, size, invalidate } = useThree();
  const factor = useRef(1);
  useEffect(() => {
    const next = Math.max(1, aspect / (size.width / size.height));
    camera.position.multiplyScalar(next / factor.current);
    factor.current = next;
    invalidate();
  }, [camera, size.width, size.height, aspect, invalidate]);
  return null;
}
